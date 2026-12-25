import "server-only";
import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  like,
  lt,
  lte,
  ne,
} from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  orderItems,
  orders,
  payments,
  products,
  skus,
  subscriptions,
} from "@/server/db/schema";
import {
  addDays,
  chargeFor,
  productDetailSchema,
  todayKst,
  type Address,
  type ListFilter,
  type SubscribeRules,
  type SubscriptionInput,
} from "@/lib/commerce";
import { toss, TossError, type TossPayment } from "@/server/payments";
import { atomic, type AddStatement } from "./atomic";
import {
  audit,
  ensure,
  offset,
  paginate,
  shopSettings,
  stamp,
  updated,
  type Executor,
} from "./commerce-support";
import { insertOrder, releaseReservations } from "./orders";
import { applyCharge, markUnknown } from "./payments";
import { uuid } from "./id";
import type { PageRequest } from "./types";

type Row = typeof subscriptions.$inferSelect;
/** 이만큼 연달아 실패하면 끝낸다. 하루에 한 번씩 다시 시도한다. */
const MAX_FAILURES = 3;
/** 건너뛰기로 미룰 수 있는 가장 먼 날. */
const MAX_SKIP_DAYS = 26 * 7;
const LIVE: Row["status"][] = ["active", "past_due"];

const joined = (db: Executor) =>
  db
    .select({ subscription: subscriptions, sku: skus, product: products })
    .from(subscriptions)
    .innerJoin(skus, eq(skus.id, subscriptions.skuId))
    .innerJoin(products, eq(products.id, skus.productId));
export type SubscriptionRecord = Awaited<ReturnType<typeof findMine>>[number];

export async function findMine(customerId: string) {
  return joined(await getDb())
    .where(
      and(
        eq(subscriptions.customerId, customerId),
        inArray(subscriptions.status, LIVE),
      ),
    )
    .orderBy(asc(subscriptions.nextOn), asc(subscriptions.createdAt));
}
export async function findAll(filter: ListFilter, pageable: PageRequest) {
  const db = await getDb();
  const where = and(
    filter.status
      ? eq(subscriptions.status, filter.status as Row["status"])
      : ne(subscriptions.status, "pending"),
    filter.search
      ? like(subscriptions.customerEmail, `%${filter.search}%`)
      : undefined,
  );
  const rows = await joined(db)
    .where(where)
    .orderBy(desc(subscriptions.createdAt), desc(subscriptions.id))
    .limit(pageable.limit)
    .offset(offset(pageable));
  const [total] = await db
    .select({ value: count() })
    .from(subscriptions)
    .where(where);
  return paginate(rows, total.value, pageable);
}

const itemOf = async (db: Executor, skuId: string) => {
  const [row] = await db
    .select({ sku: skus, product: products })
    .from(skus)
    .innerJoin(products, eq(products.id, skus.productId))
    .where(eq(skus.id, skuId));
  const onSale =
    row &&
    row.sku.active &&
    !row.sku.deletedAt &&
    row.product.status === "active" &&
    !row.product.deletedAt;
  return onSale ? row : null;
};

/** 카드 등록 창으로 보내기 전에 신청을 적어 둔다. 아직 결제하지 않는다. */
export async function prepare(
  input: SubscriptionInput,
  address: Address,
  rules: SubscribeRules,
  customer: { id: string; email: string },
) {
  ensure(rules.open, "지금은 정기배송을 새로 받지 않습니다.");
  ensure(rules.weeks.includes(input.weeks), "받는 주기를 골라주세요.");
  const settings = shopSettings();
  return atomic(async (tx, add) => {
    const item = await itemOf(tx, input.skuId);
    ensure(item, "판매 중인 상품만 정기배송으로 받을 수 있습니다.");
    const detail = productDetailSchema.parse(JSON.parse(item.product.detail));
    ensure(
      detail.feeding.guide.length,
      "정기배송으로 받을 수 없는 상품입니다.",
    );
    ensure(
      item.sku.onHand - item.sku.reserved >= input.quantity,
      `${item.product.name}의 재고가 부족합니다.`,
      "OUT_OF_STOCK",
    );
    const charge = chargeFor(item.sku.price, input.quantity, rules.discount, {
      fee: settings.shippingFee,
      freeFrom: settings.freeShippingThreshold,
    });
    ensure(
      charge.total === input.expectedTotal,
      "결제 금액이 바뀌었습니다. 화면을 새로고침해 주세요.",
      "PRICE_CHANGED",
    );
    const id = uuid();
    add(
      tx.insert(subscriptions).values({
        id,
        customerId: customer.id,
        customerEmail: customer.email,
        skuId: input.skuId,
        quantity: input.quantity,
        weeks: input.weeks,
        unitPrice: charge.unitPrice,
        shippingFee: charge.shippingFee,
        shippingAddress: JSON.stringify(address),
        nextOn: todayKst(),
        ...stamp(),
      }),
    );
    return id;
  });
}

function finish(
  tx: Executor,
  add: AddStatement,
  id: string,
  reason: string,
  actorId: string,
) {
  add(
    tx
      .update(subscriptions)
      .set({
        status: "ended",
        endReason: reason,
        endedAt: new Date(),
        // 끝난 정기배송의 카드와 주소는 더 쓰지 않는다. 보낸 주문의 주소는 주문에 남는다.
        billingKey: null,
        shippingAddress: "",
        ...updated(),
      })
      .where(eq(subscriptions.id, id)),
  );
  add(audit(tx, actorId, "subscription.ended", id, { reason }));
}
const postpone = (id: string) =>
  atomic(async (tx, add) => {
    add(
      tx
        .update(subscriptions)
        .set({ nextOn: addDays(todayKst(), 1), ...updated() })
        .where(eq(subscriptions.id, id)),
    );
  });

export type ChargeResult = "paid" | "stock" | "declined" | "unknown";
type Prepared = {
  fresh: boolean;
  subscription: Row;
  order: typeof orders.$inferSelect;
  payment: typeof payments.$inferSelect;
  orderName: string;
};
/** 이번 회차의 주문을 하나만 만든다. 앞선 시도가 응답을 못 받고 끝났으면 그 주문을 다시 쓴다. */
async function prepareCharge(id: string): Promise<Prepared | null> {
  const settings = shopSettings();
  const made = await atomic(async (tx, add) => {
    const [subscription] = await tx
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.id, id));
    ensure(
      subscription && LIVE.includes(subscription.status),
      "받고 있는 정기배송이 아닙니다.",
    );
    const [waiting] = await tx
      .select({ id: orders.id })
      .from(orders)
      .where(and(eq(orders.subscriptionId, id), eq(orders.status, "pending")))
      .limit(1);
    if (waiting) return { orderId: waiting.id, fresh: false };
    const item = await itemOf(tx, subscription.skuId);
    if (!item || item.sku.onHand - item.sku.reserved < subscription.quantity)
      return null;
    const order = insertOrder(tx, add, {
      customer: {
        id: subscription.customerId,
        email: subscription.customerEmail,
      },
      requestKey: `subscription-${uuid()}`,
      address: subscription.shippingAddress,
      shippingFee: subscription.shippingFee,
      mode: settings.mode,
      reservationMinutes: settings.reservationMinutes,
      lines: [
        {
          ...item,
          quantity: subscription.quantity,
          unitPrice: subscription.unitPrice,
        },
      ],
      subscriptionId: id,
    });
    return { orderId: order.id, fresh: true };
  });
  if (!made) return null;
  const db = await getDb();
  const [row] = await db
    .select({
      subscription: subscriptions,
      order: orders,
      payment: payments,
      orderName: orderItems.productName,
    })
    .from(orders)
    .innerJoin(payments, eq(payments.orderId, orders.id))
    .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
    .innerJoin(subscriptions, eq(subscriptions.id, orders.subscriptionId))
    .where(eq(orders.id, made.orderId))
    .limit(1);
  return { ...row, fresh: made.fresh };
}
/** 카드사가 거절했다. 주문을 닫고 내일 다시 시도하며, 세 번 실패하면 끝낸다. */
async function declined(
  { subscription: { id }, order, payment }: Prepared,
  code: string,
  first: boolean,
) {
  await atomic(async (tx, add) => {
    const [subscription] = await tx
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.id, id));
    const [current] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, order.id));
    if (current.status === "pending") {
      await releaseReservations(tx, add, order.id);
      add(
        tx
          .update(orders)
          .set({ status: "cancelled", paymentStatus: "failed", ...updated() })
          .where(eq(orders.id, order.id)),
      );
      add(
        tx
          .update(payments)
          .set({ status: "failed", lastError: code, ...updated() })
          .where(eq(payments.id, payment.id)),
      );
      add(audit(tx, "payment", "payment.failed", order.id, { code }));
    }
    if (subscription.status === "ended") return;
    const failedCount = subscription.failedCount + 1;
    if (first || failedCount >= MAX_FAILURES)
      finish(tx, add, id, "카드 결제가 되지 않음", "subscription");
    else
      add(
        tx
          .update(subscriptions)
          .set({
            status: "past_due",
            failedCount,
            nextOn: addDays(todayKst(), 1),
            ...updated(),
          })
          .where(eq(subscriptions.id, id)),
      );
  });
}
async function charge(id: string, first = false): Promise<ChargeResult> {
  const prepared = await prepareCharge(id);
  if (!prepared) {
    // 품절이거나 판매를 멈췄다. 결제하지 않고 내일 다시 본다. 첫 회차면 받지 않은 것으로 끝낸다.
    if (first)
      await atomic(async (tx, add) =>
        finish(tx, add, id, "재고가 없음", "subscription"),
      );
    else await postpone(id);
    return "stock";
  }
  const { subscription, order, payment, fresh } = prepared;
  try {
    ensure(subscription.billingKey, "등록한 카드가 없습니다.");
    // 다시 시도할 때는 앞선 요청이 승인됐는지 먼저 본다. 두 번 결제하지 않는다.
    let remote: TossPayment | null = fresh
      ? null
      : await toss.findByOrder(payment.providerOrderId, payment.mode);
    if (!remote)
      try {
        remote = await toss.charge(
          subscription.billingKey,
          {
            customerKey: subscription.customerId,
            amount: payment.amount,
            orderId: payment.providerOrderId,
            orderName: `${prepared.orderName} 정기배송`,
            customerEmail: order.customerEmail,
          },
          payment.mode,
          payment.idempotencyKey,
        );
      } catch (error) {
        if (!(error instanceof TossError) || !error.uncertain) throw error;
        remote = await toss.findByOrder(payment.providerOrderId, payment.mode);
        if (!remote) throw error;
      }
    // 승인과 함께 다음 결제일도 미룬다(payments.ts 의 advanceSubscription).
    await applyCharge(payment.id, remote);
    if (remote.status === "DONE") return "paid";
    await declined(prepared, remote.status, first);
    return "declined";
  } catch (error) {
    if (error instanceof TossError && !error.uncertain) {
      await declined(prepared, error.code, first);
      return "declined";
    }
    // 승인됐는지 모른다. 주문을 남겨 두고 다음 확인 때 주문번호로 찾는다.
    await markUnknown(payment.id, error);
    await postpone(id);
    return "unknown";
  }
}

/** 카드 등록을 마치고 돌아온 요청. 첫 회차를 바로 결제한다. */
export async function activate(
  id: string,
  input: { authKey: string; customerKey: string },
  customerId: string,
): Promise<ChargeResult> {
  ensure(input.customerKey === customerId, "카드를 등록한 회원이 다릅니다.");
  const db = await getDb();
  const [found] = await db
    .select()
    .from(subscriptions)
    .where(
      and(eq(subscriptions.id, id), eq(subscriptions.customerId, customerId)),
    );
  ensure(found, "신청 내용을 찾을 수 없습니다.", "NOT_FOUND");
  // 돌아온 주소를 새로고침해도 다시 결제하지 않는다.
  if (found.status !== "pending")
    return LIVE.includes(found.status) ? "paid" : "declined";
  const { billingKey, cardLabel } = await toss.issueBillingKey(
    input,
    shopSettings().mode,
  );
  await atomic(async (tx, add) => {
    const [row] = await tx
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.id, id));
    ensure(row?.status === "pending", "이미 처리한 신청입니다.");
    add(
      tx
        .update(subscriptions)
        .set({
          status: "active",
          nextOn: todayKst(),
          billingKey,
          cardLabel,
          ...updated(),
        })
        .where(eq(subscriptions.id, id)),
    );
    add(audit(tx, customerId, "subscription.started", id));
  });
  return charge(id, true);
}

async function mine(tx: Executor, id: string, customerId: string) {
  const [row] = await tx
    .select()
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.id, id),
        eq(subscriptions.customerId, customerId),
        inArray(subscriptions.status, LIVE),
      ),
    );
  ensure(row, "받고 있는 정기배송이 아닙니다.", "NOT_FOUND");
  return row;
}
/** 다음 것을 한 번 건너뛴다. 결제일이 한 주기만큼 뒤로 간다. */
export async function skip(id: string, customerId: string) {
  await atomic(async (tx, add) => {
    const row = await mine(tx, id, customerId);
    ensure(
      row.status === "active",
      "결제가 되지 않은 회차는 건너뛸 수 없습니다.",
    );
    ensure(row.nextOn > todayKst(), "오늘 결제하는 것은 건너뛸 수 없습니다.");
    const nextOn = addDays(row.nextOn, row.weeks * 7);
    ensure(
      nextOn <= addDays(todayKst(), MAX_SKIP_DAYS),
      "더 미룰 수 없습니다. 오래 쉬려면 해지하고 다시 시작해주세요.",
    );
    add(
      tx
        .update(subscriptions)
        .set({
          nextOn,
          skippedFrom: row.skippedFrom ?? row.nextOn,
          ...updated(),
        })
        .where(eq(subscriptions.id, id)),
    );
    add(audit(tx, customerId, "subscription.skipped", id, { nextOn }));
  });
}
/** 건너뛴 결제일이 아직 오지 않았으면 되돌린다. */
export async function unskip(id: string, customerId: string) {
  await atomic(async (tx, add) => {
    const row = await mine(tx, id, customerId);
    ensure(
      row.skippedFrom && row.skippedFrom > todayKst(),
      "되돌릴 수 있는 날이 지났습니다.",
    );
    add(
      tx
        .update(subscriptions)
        .set({ nextOn: row.skippedFrom, skippedFrom: null, ...updated() })
        .where(eq(subscriptions.id, id)),
    );
    add(audit(tx, customerId, "subscription.unskipped", id));
  });
}
/** 바로 끝낸다. 이미 결제한 것은 그대로 보낸다. */
export async function cancel(id: string, customerId: string) {
  await atomic(async (tx, add) => {
    await mine(tx, id, customerId);
    finish(tx, add, id, "본인이 해지", customerId);
  });
}
export async function end(id: string, reason: string, actorId: string) {
  await atomic(async (tx, add) => {
    const [row] = await tx
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.id, id));
    ensure(row, "정기배송을 찾을 수 없습니다.", "NOT_FOUND");
    ensure(row.status !== "ended", "이미 끝난 정기배송입니다.");
    finish(tx, add, id, reason, actorId);
  });
}

/**
 * 한 시간에 한 번(`/cron/bill-subscriptions`). 결제일이 된 것을 결제한다.
 * 처리한 것은 다음 결제일이 뒤로 가므로 여러 번 불러도 두 번 결제하지 않는다.
 */
export async function billDue(limit = 50) {
  const db = await getDb();
  await atomic(async (tx, add) => {
    const stale = await tx
      .select({ id: subscriptions.id })
      .from(subscriptions)
      .where(
        and(
          eq(subscriptions.status, "pending"),
          lt(subscriptions.createdAt, new Date(Date.now() - 86_400_000)),
        ),
      )
      .limit(100);
    // 카드를 등록하지 않고 나간 신청에는 주소가 남아 있어 통째로 지운다.
    for (const { id } of stale)
      add(tx.delete(subscriptions).where(eq(subscriptions.id, id)));
  });
  const due = await db
    .select({ id: subscriptions.id })
    .from(subscriptions)
    .where(
      and(
        inArray(subscriptions.status, LIVE),
        lte(subscriptions.nextOn, todayKst()),
      ),
    )
    .orderBy(asc(subscriptions.nextOn), asc(subscriptions.updatedAt))
    .limit(limit);
  const result = { paid: 0, stock: 0, failed: 0 };
  for (const { id } of due) {
    try {
      const outcome = await charge(id);
      if (outcome === "paid" || outcome === "stock") result[outcome]++;
      else result.failed++;
    } catch {
      result.failed++;
    }
  }
  return result;
}
