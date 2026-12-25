import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  afterEach,
  beforeEach,
  expect,
  it,
  vi,
  type MockInstance,
} from "vitest";
import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { eq } from "drizzle-orm";
import { v7 as uuid } from "uuid";
import type { Database } from "@/server/db";
import * as schema from "@/server/db/schema";
import {
  addDays,
  emptyProductDetail,
  subscribeSchema,
  todayKst,
} from "@/lib/commerce";
import type { TossPayment } from "@/server/payments";

const context = vi.hoisted(() => ({ db: null as Database | null }));
vi.mock("@/server/db", () => ({ getDb: async () => context.db! }));
vi.mock("@/server/config", () => ({
  config: {
    SHOP_NAME: "Test shop",
    SHOP_SHIPPING_FEE: "3000",
    SHOP_FREE_SHIPPING_THRESHOLD: "50000",
    STOCK_RESERVATION_MINUTES: "30",
    PAYMENT_MODE: "test",
    TOSS_CLIENT_KEY: "test_gck_fixture_only",
    TOSS_SECRET_KEY: "test_gsk_fixture_only",
    TOSS_MID: "widget-merchant",
    TOSS_BILLING_CLIENT_KEY: "test_ck_fixture_only",
    TOSS_BILLING_SECRET_KEY: "test_sk_fixture_only",
    TOSS_BILLING_MID: "billing-merchant",
    APP_URL: "http://localhost:3000",
  },
}));
import { toss, TossError } from "@/server/payments";
import * as catalog from "@/server/repository/catalog";
import * as orders from "@/server/repository/orders";
import * as payments from "@/server/repository/payments";
import * as subscriptions from "@/server/repository/subscriptions";

let dir: string;
let client: Client;
let skuId: string;
let productId: string;
let customer: { id: string; email: string };
const rules = subscribeSchema.parse({ discount: 10 });
const page = { page: 1, limit: 20 };
const all = { search: "", status: "" };
const address = {
  name: "Test customer",
  phone: "01000000000",
  postalCode: "12345",
  address: "Test address",
  detail: "101",
  memo: "",
};
/** 20,000원에서 10% 할인한 둘과 배송비. */
const input = () => ({ skuId, quantity: 2, weeks: 4, expectedTotal: 39000 });

/** 토스가 가진 자동결제 기록. 주문번호마다 하나다. */
let ledger: Map<string, TossPayment>;
let answer: "approve" | "decline" | "timeout" | "timeout-after-approval";
let charge: MockInstance<typeof toss.charge>;
beforeEach(async () => {
  // 가짜로 바꾸지 않은 요청이 토스로 나가지 않게 막는다.
  vi.stubGlobal("fetch", () => {
    throw new Error("network is blocked in tests");
  });
  charge = vi.spyOn(toss, "charge");
  vi.useFakeTimers({
    now: new Date("2027-01-04T03:00:00Z"),
    toFake: ["Date"],
  });
  ledger = new Map();
  answer = "approve";
  vi.spyOn(toss, "issueBillingKey").mockResolvedValue({
    billingKey: "billing-key",
    cardLabel: "예시카드 끝자리 0000",
  });
  vi.spyOn(toss, "findByOrder").mockImplementation(
    async (orderId) => ledger.get(orderId) ?? null,
  );
  charge.mockImplementation(async (_key, request) => {
    if (answer === "decline") throw new TossError("REJECT_CARD_COMPANY", false);
    if (answer === "timeout") throw new TossError("NETWORK_UNKNOWN", true);
    const done: TossPayment = ledger.get(request.orderId) ?? {
      paymentKey: `key-${request.orderId}`,
      orderId: request.orderId,
      mId: "billing-merchant",
      currency: "KRW",
      status: "DONE",
      totalAmount: request.amount,
      balanceAmount: request.amount,
      method: "카드",
      approvedAt: new Date().toISOString(),
      receipt: null,
      cancels: [],
    };
    ledger.set(request.orderId, done);
    return done;
  });
  dir = mkdtempSync(join(tmpdir(), "subscription-test-"));
  client = createClient({ url: `file:${join(dir, "test.db")}` });
  const db = drizzle(client, { schema });
  context.db = db as unknown as Database;
  await migrate(db, { migrationsFolder: "migrations" });
  customer = { id: uuid(), email: "customer@example.test" };
  await db.insert(schema.appAuthUser).values({
    ...customer,
    name: "Test",
    emailVerified: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  skuId = productId = "";
  productId = await catalog.save(product(), "admin-test");
  skuId = (await catalog.findById(productId)).skus[0].id;
  await stock(10);
});
afterEach(() => {
  client.close();
  rmSync(dir, { recursive: true, force: true });
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const product = (price = 20000) => ({
  name: "Test food",
  slug: "test-food",
  categoryId: null,
  description: "",
  status: "active" as const,
  images: [],
  detail: {
    ...emptyProductDetail(),
    feeding: {
      basis: "day" as const,
      maxTimes: 4,
      guide: [{ kg: 5, amount: 90 }],
    },
  },
  skus: [
    {
      ...(skuId && productId ? { id: skuId } : {}),
      code: "FOOD-1",
      options: [{ name: "용량", value: "1.6kg" }],
      price,
      active: true,
    },
  ],
});
const stock = (quantity: number) =>
  catalog.adjustStock(
    { skuId, quantity, reason: "입고", requestKey: uuid() },
    "admin-test",
  );
const onHand = async () => {
  const [sku] = (await catalog.findById(productId)).skus;
  return { onHand: sku.onHand, reserved: sku.reserved };
};
const row = async (id: string) =>
  (
    await context
      .db!.select()
      .from(schema.subscriptions)
      .where(eq(schema.subscriptions.id, id))
  )[0];
const prepare = () => subscriptions.prepare(input(), address, rules, customer);
const card = () => ({ authKey: "auth", customerKey: customer.id });
async function started() {
  const id = await prepare();
  expect(await subscriptions.activate(id, card(), customer.id)).toBe("paid");
  return id;
}
const orderCount = async () => (await orders.findAll(all, page)).total;

it("charges the first delivery at once and makes one ordinary paid order", async () => {
  const id = await started();
  expect(await row(id)).toMatchObject({
    status: "active",
    nextOn: "2027-02-01",
    unitPrice: 18000,
    shippingFee: 3000,
    cardLabel: "예시카드 끝자리 0000",
  });
  const [order] = (await orders.findAll(all, page)).items;
  expect(order).toMatchObject({
    status: "confirmed",
    paymentStatus: "paid",
    total: 39000,
    subscriptionId: id,
  });
  expect(await onHand()).toEqual({ onHand: 8, reserved: 0 });
  // 돌아온 주소를 새로고침해도 다시 결제하지 않는다.
  expect(await subscriptions.activate(id, card(), customer.id)).toBe("paid");
  expect(charge).toHaveBeenCalledTimes(1);
});

it("refuses a changed price, a product without a feeding table and somebody else's card", async () => {
  await expect(
    subscriptions.prepare(
      { ...input(), expectedTotal: 1000 },
      address,
      rules,
      customer,
    ),
  ).rejects.toThrow("금액");
  await expect(
    subscriptions.prepare(
      input(),
      address,
      { ...rules, open: false },
      customer,
    ),
  ).rejects.toThrow("새로 받지");
  await expect(
    subscriptions.prepare(
      { ...input(), weeks: 3 },
      address,
      { ...rules, weeks: [2] },
      customer,
    ),
  ).rejects.toThrow("주기");
  const id = await prepare();
  await expect(subscriptions.activate(id, card(), uuid())).rejects.toThrow();
  await catalog.save(
    { ...product(), id: productId, detail: emptyProductDetail() },
    "admin-test",
  );
  await expect(prepare()).rejects.toThrow("받을 수 없는 상품");
  expect(charge).not.toHaveBeenCalled();
});

it("bills once per interval at the price agreed at the start", async () => {
  const id = await started();
  await catalog.save({ ...product(50000), id: productId }, "admin-test");
  expect(await subscriptions.billDue()).toEqual({
    paid: 0,
    stock: 0,
    failed: 0,
  });
  vi.setSystemTime(new Date("2027-02-01T03:00:00Z"));
  expect((await subscriptions.billDue()).paid).toBe(1);
  expect((await subscriptions.billDue()).paid).toBe(0);
  expect(charge).toHaveBeenCalledTimes(2);
  expect(charge.mock.lastCall?.[1].amount).toBe(39000);
  expect((await row(id)).nextOn).toBe("2027-03-01");
  expect(await orderCount()).toBe(2);
});

it("skips one delivery, gives it back before the day and then lets it pass", async () => {
  const id = await started();
  await subscriptions.skip(id, customer.id);
  expect(await row(id)).toMatchObject({
    nextOn: "2027-03-01",
    skippedFrom: "2027-02-01",
  });
  await subscriptions.unskip(id, customer.id);
  expect((await row(id)).nextOn).toBe("2027-02-01");
  await subscriptions.skip(id, customer.id);
  vi.setSystemTime(new Date("2027-02-01T03:00:00Z"));
  expect((await subscriptions.billDue()).paid).toBe(0);
  await expect(subscriptions.unskip(id, customer.id)).rejects.toThrow("지났");
  await expect(subscriptions.skip(id, uuid())).rejects.toThrow("아닙니다");
  vi.setSystemTime(new Date("2027-03-01T03:00:00Z"));
  await expect(subscriptions.skip(id, customer.id)).rejects.toThrow("오늘");
  expect((await subscriptions.billDue()).paid).toBe(1);
  expect((await row(id)).skippedFrom).toBeNull();
});

it("stops billing after a cancellation and drops the card and address", async () => {
  const id = await started();
  await subscriptions.cancel(id, customer.id);
  expect(await row(id)).toMatchObject({
    status: "ended",
    billingKey: null,
    shippingAddress: "",
  });
  vi.setSystemTime(new Date("2027-02-01T03:00:00Z"));
  expect((await subscriptions.billDue()).paid).toBe(0);
  expect(await subscriptions.findMine(customer.id)).toEqual([]);
  // 이미 결제한 주문은 그대로 남는다.
  expect((await orders.findAll(all, page)).items[0].status).toBe("confirmed");
});

it("ends at once when the first charge is declined, and retries later ones three days", async () => {
  answer = "decline";
  const first = await prepare();
  expect(await subscriptions.activate(first, card(), customer.id)).toBe(
    "declined",
  );
  expect((await row(first)).status).toBe("ended");
  expect(await onHand()).toEqual({ onHand: 10, reserved: 0 });

  answer = "approve";
  const id = await started();
  answer = "decline";
  let day = "2027-02-01";
  for (const status of ["past_due", "past_due", "ended"]) {
    vi.setSystemTime(new Date(`${day}T03:00:00Z`));
    expect((await subscriptions.billDue()).failed).toBe(1);
    expect((await subscriptions.billDue()).failed).toBe(0);
    expect((await row(id)).status).toBe(status);
    day = addDays(day, 1);
  }
  expect(await onHand()).toEqual({ onHand: 8, reserved: 0 });
});

it("goes back to normal when a retry is approved", async () => {
  const id = await started();
  answer = "decline";
  vi.setSystemTime(new Date("2027-02-01T03:00:00Z"));
  await subscriptions.billDue();
  answer = "approve";
  vi.setSystemTime(new Date("2027-02-02T03:00:00Z"));
  expect((await subscriptions.billDue()).paid).toBe(1);
  expect(await row(id)).toMatchObject({
    status: "active",
    failedCount: 0,
    nextOn: "2027-03-02",
  });
});

it.each([
  ["retries the same order when Toss never got the request", "timeout", 3],
  ["finds the approval when only the answer was lost", "approve-lost", 2],
])("%s", async (_name, kind, calls) => {
  const id = await started();
  vi.setSystemTime(new Date("2027-02-01T03:00:00Z"));
  const find = vi.mocked(toss.findByOrder);
  if (kind === "timeout") answer = "timeout";
  else {
    // 승인은 됐는데 응답도 조회도 못 받았다.
    const approve = charge.getMockImplementation()!;
    charge.mockImplementationOnce(async (...args) => {
      await approve(...args);
      throw new TossError("NETWORK_UNKNOWN", true);
    });
    find.mockResolvedValueOnce(null);
  }
  expect((await subscriptions.billDue()).failed).toBe(1);
  expect(await row(id)).toMatchObject({
    status: "active",
    nextOn: "2027-02-02",
  });
  expect(await orderCount()).toBe(2);
  const key = charge.mock.lastCall?.[3];
  answer = "approve";
  vi.setSystemTime(new Date("2027-02-02T03:00:00Z"));
  expect((await subscriptions.billDue()).paid).toBe(1);
  expect(charge).toHaveBeenCalledTimes(calls);
  expect(charge.mock.lastCall?.[3]).toBe(key);
  expect(await orderCount()).toBe(2);
  expect((await row(id)).nextOn).toBe("2027-03-02");
});

it("does not charge again when reconciliation settles an unknown charge first", async () => {
  const id = await started();
  vi.setSystemTime(new Date("2027-02-01T03:00:00Z"));
  const approve = charge.getMockImplementation()!;
  charge.mockImplementationOnce(async (...args) => {
    await approve(...args);
    throw new TossError("NETWORK_UNKNOWN", true);
  });
  vi.mocked(toss.findByOrder).mockResolvedValueOnce(null);
  await subscriptions.billDue();
  expect(await payments.reconcilePending()).toEqual({
    succeeded: 1,
    failed: 0,
  });
  expect((await row(id)).nextOn).toBe("2027-03-01");
  vi.setSystemTime(new Date("2027-02-02T03:00:00Z"));
  expect((await subscriptions.billDue()).paid).toBe(0);
  expect(charge).toHaveBeenCalledTimes(2);
});

it("waits a day without charging while the product is sold out", async () => {
  const id = await started();
  await stock(-7);
  vi.setSystemTime(new Date("2027-02-01T03:00:00Z"));
  expect(await subscriptions.billDue()).toEqual({
    paid: 0,
    stock: 1,
    failed: 0,
  });
  expect((await row(id)).nextOn).toBe("2027-02-02");
  await stock(5);
  vi.setSystemTime(new Date("2027-02-02T03:00:00Z"));
  expect((await subscriptions.billDue()).paid).toBe(1);
  expect(charge).toHaveBeenCalledTimes(2);
});

it("deletes applications whose card was never registered after a day", async () => {
  const id = await prepare();
  await subscriptions.billDue();
  expect(await row(id)).toBeTruthy();
  vi.setSystemTime(new Date("2027-01-05T04:00:00Z"));
  await subscriptions.billDue();
  expect(await row(id)).toBeUndefined();
  expect(todayKst()).toBe("2027-01-05");
});

it("refunds a delivery with the billing keys and leaves the subscription running", async () => {
  const id = await started();
  const [order] = (await orders.findAll(all, page)).items;
  const detail = await orders.findById(order.id);
  const [remote] = ledger.values();
  const find = vi.spyOn(toss, "find").mockImplementation(async () => remote);
  const cancel = vi
    .spyOn(toss, "cancel")
    .mockImplementation(async (_key, amount, reason) => {
      remote.balanceAmount -= amount;
      remote.status = "PARTIAL_CANCELED";
      remote.cancels!.push({
        transactionKey: uuid(),
        cancelReason: reason,
        cancelAmount: amount,
        cancelStatus: "DONE",
        canceledAt: new Date().toISOString(),
      });
      return remote;
    });
  await payments.requestRefund(
    {
      orderId: order.id,
      requestKey: uuid(),
      items: [{ orderItemId: detail.items[0].id, quantity: 1 }],
      refundShipping: false,
      restock: true,
      reason: "한 봉지 반품",
    },
    "admin-test",
  );
  expect(find.mock.lastCall?.[2]).toBe("billing");
  expect(cancel.mock.lastCall?.[5]).toBe("billing");
  expect((await row(id)).status).toBe("active");
});

it("lets the administrator list and end a delivery", async () => {
  const id = await started();
  const listed = await subscriptions.findAll(all, page);
  expect(listed.items.map(({ subscription }) => subscription.id)).toEqual([id]);
  await subscriptions.end(id, "고객 요청", "admin-test");
  expect(await row(id)).toMatchObject({
    status: "ended",
    endReason: "고객 요청",
  });
  await expect(
    subscriptions.end(id, "고객 요청", "admin-test"),
  ).rejects.toThrow("이미 끝난");
});
