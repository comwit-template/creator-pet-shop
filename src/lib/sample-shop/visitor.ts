import {
  addDays,
  chargeFor,
  formatMoney,
  schedule,
  todayKst,
  type CartView,
  type OrderView,
  type SubscriptionView,
} from "@/lib/commerce";
import type { CartAPI } from "@/services/app/api/cart";
import type { CustomerOrdersAPI } from "@/services/app/api/orders";
import type { SubscriptionsAPI } from "@/services/app/api/subscriptions";
import type { UserAPI } from "@/services/app/api/user";
import { read, write } from "./browser";
import { sampleData } from "./catalog";
import { sampleShipping } from "./shipping";

const SUBSCRIPTIONS = "sample-shop:subscriptions";
const CART = "sample-shop:cart";
const ORDERS = "sample-shop:orders";

/** 로그인 없이 쓰는 견본 손님. 장바구니와 주문 화면이 로그인한 손님과 같은 길로 열린다. */
export const sampleUser: UserAPI = {
  getMe: async () => ({
    id: "sample-shopper",
    name: "견본 손님",
    email: "sample@example.com",
    emailVerified: true,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  }),
};

const quantities = () => read<Record<string, number>>(CART, {});

export const sampleCart: CartAPI = {
  async find(): Promise<CartView> {
    const saved = quantities();
    const items: CartView["items"] = sampleData.products.flatMap((product) =>
      product.skus
        .filter((sku) => saved[sku.id] > 0)
        .map((sku) => ({
          skuId: sku.id,
          productId: product.id,
          image:
            product.images.find(
              (image) =>
                image.url ===
                product.detail.swatches.find((swatch) =>
                  sku.options.some((option) => option.value === swatch.value),
                )?.image,
            ) ??
            product.images[0] ??
            null,
          name: product.name,
          optionLabel: sku.optionLabel,
          quantity: saved[sku.id],
          available: sku.available,
          unitPrice: sku.price,
          priceLabel: sku.priceLabel,
          purchasable: sku.available >= saved[sku.id],
        })),
    );
    const subtotal = items.reduce(
      (sum, line) => sum + line.unitPrice * line.quantity,
      0,
    );
    const shippingFee =
      items.length && subtotal < sampleShipping.freeFrom
        ? sampleShipping.fee
        : 0;
    const total = subtotal + shippingFee;
    return {
      items,
      subtotal,
      shippingFee,
      total,
      totalLabel: formatMoney(total),
    };
  },
  async setQuantity(skuId, quantity) {
    const sku = sampleData.products
      .flatMap((product) => product.skus)
      .find((entry) => entry.id === skuId);
    if (!sku || !Number.isInteger(quantity) || quantity < 0)
      throw new Error("수량을 확인해 주세요.");
    if (quantity > sku.available)
      throw new Error(`한 번에 ${sku.available}개까지 담을 수 있어요.`);
    const { [skuId]: _previous, ...rest } = quantities();
    write(CART, quantity ? { ...rest, [skuId]: quantity } : rest);
  },
};

const savedOrders = () => read<OrderView[]>(ORDERS, []);

/** 결제와 배송이 없는 주문. 최근 10건만 이 브라우저에 남긴다. */
export const sampleOrders: CustomerOrdersAPI & {
  place(): Promise<string>;
} = {
  async findAll(_filter, { page, limit }) {
    const orders = savedOrders();
    return {
      items: orders.slice((page - 1) * limit, page * limit),
      page,
      limit,
      total: orders.length,
      totalPages: Math.ceil(orders.length / limit),
    };
  },
  async find(id) {
    const order = savedOrders().find((entry) => entry.id === id);
    if (!order) throw new Error("주문을 찾을 수 없어요.");
    return order;
  },
  async cancel(id) {
    write(
      ORDERS,
      savedOrders().filter((order) => order.id !== id),
    );
  },
  async place() {
    const cart = await sampleCart.find();
    if (!cart.items.length || cart.items.some((line) => !line.purchasable))
      throw new Error("장바구니를 확인해 주세요.");
    const now = new Date();
    const id = `sample-${now.getTime()}`;
    const order: OrderView = {
      id,
      number: `견본-${String(now.getTime()).slice(-6)}`,
      customerEmail: "",
      status: "sample",
      statusLabel: "견본 주문",
      paymentStatus: "sample",
      paymentLabel: "결제 없음",
      fulfillmentStatus: "sample",
      fulfillmentLabel: "배송 없음",
      total: cart.total,
      totalLabel: cart.totalLabel,
      createdLabel: now.toLocaleDateString("ko-KR", {
        month: "long",
        day: "numeric",
      }),
      expiresLabel: "",
      subtotalLabel: formatMoney(cart.subtotal),
      shippingFee: cart.shippingFee,
      shippingLabel: cart.shippingFee ? formatMoney(cart.shippingFee) : "무료",
      address: {
        name: "",
        phone: "",
        postalCode: "",
        address: "견본 주문은 발송하지 않습니다.",
        detail: "",
        memo: "",
      },
      items: cart.items.map((line) => ({
        id: line.skuId,
        skuId: line.skuId,
        name: line.name,
        skuCode: line.skuId,
        optionLabel: line.optionLabel,
        unitPrice: line.unitPrice,
        priceLabel: line.priceLabel,
        quantity: line.quantity,
        refundedQuantity: 0,
        refundableQuantity: 0,
        image: line.image,
      })),
      payment: null,
      refunds: [],
      shipment: null,
      history: [],
    };
    write(ORDERS, [order, ...savedOrders()].slice(0, 10));
    write(CART, {});
    return id;
  },
};

type SavedSubscription = {
  id: string;
  skuId: string;
  quantity: number;
  weeks: number;
  total: number;
  nextOn: string;
  skippedFrom?: string;
};
const savedSubscriptions = () => read<SavedSubscription[]>(SUBSCRIPTIONS, []);
/** 견본은 결제하지 않는다. 날짜가 지났으면 받은 것으로 보고 다음 날짜로 넘긴다. */
function upcoming(saved: SavedSubscription): SavedSubscription {
  const today = todayKst();
  let { nextOn } = saved;
  while (nextOn < today) nextOn = addDays(nextOn, saved.weeks * 7);
  return nextOn === saved.nextOn
    ? saved
    : { ...saved, nextOn, skippedFrom: undefined };
}
const changeSubscription = (
  id: string,
  change: (saved: SavedSubscription) => SavedSubscription | null,
) =>
  write(
    SUBSCRIPTIONS,
    savedSubscriptions().flatMap((saved) =>
      saved.id === id ? (change(upcoming(saved)) ?? []) : saved,
    ),
  );
const findSku = (skuId: string) => {
  for (const product of sampleData.products) {
    const sku = product.skus.find(({ id }) => id === skuId);
    if (sku) return { product, sku };
  }
  return null;
};

/** 결제와 배송이 없는 정기배송. 이 브라우저에만 남긴다. */
export const sampleSubscriptions: SubscriptionsAPI = {
  async mine() {
    return savedSubscriptions()
      .map(upcoming)
      .sort((a, b) => a.nextOn.localeCompare(b.nextOn))
      .flatMap((saved): SubscriptionView[] => {
        const found = findSku(saved.skuId);
        if (!found) return [];
        const { product, sku } = found;
        return [
          {
            id: saved.id,
            productId: product.id,
            name: product.name,
            optionLabel: sku.optionLabel,
            image: product.images[0] ?? null,
            quantity: saved.quantity,
            weeks: saved.weeks,
            total: saved.total,
            totalLabel: formatMoney(saved.total),
            status: "active",
            ...schedule(saved.nextOn, saved.weeks),
            skipped: Boolean(
              saved.skippedFrom && saved.skippedFrom > todayKst(),
            ),
            cardLabel: "",
          },
        ];
      });
  },
  async start({ skuId, quantity, weeks }) {
    const found = findSku(skuId);
    if (!found || !found.product.detail.feeding.guide.length)
      throw new Error("정기배송으로 받을 수 없는 상품이에요.");
    if (found.sku.available < quantity)
      throw new Error("지금은 재고가 모자라요.");
    const { discount } = sampleData.home.subscribe;
    const { total } = chargeFor(
      found.sku.price,
      quantity,
      discount,
      sampleShipping,
    );
    write(
      SUBSCRIPTIONS,
      [
        {
          id: `sample-${Date.now()}`,
          skuId,
          quantity,
          weeks,
          total,
          nextOn: addDays(todayKst(), weeks * 7),
        },
        ...savedSubscriptions(),
      ].slice(0, 10),
    );
    return null;
  },
  async skip(id) {
    changeSubscription(id, (saved) => ({
      ...saved,
      nextOn: addDays(saved.nextOn, saved.weeks * 7),
      skippedFrom: saved.skippedFrom ?? saved.nextOn,
    }));
  },
  async unskip(id) {
    changeSubscription(id, (saved) => ({
      ...saved,
      nextOn: saved.skippedFrom ?? saved.nextOn,
      skippedFrom: undefined,
    }));
  },
  async cancel(id) {
    changeSubscription(id, () => null);
  },
};
