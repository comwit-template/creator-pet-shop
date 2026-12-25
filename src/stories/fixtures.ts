import {
  emptyProductDetail,
  formatMoney,
  formatPriceRange,
  formatOptions,
  formatOrderNumber,
  schedule,
} from "@/lib/commerce";
import { kstCompactDateTime } from "@/lib/kst";
import { isFood } from "@/lib/feeding";
import { sampleData } from "@/lib/sample-shop";
import type {
  ProductView,
  InventoryView,
  OrderView,
  PaymentView,
  DashboardView,
  CustomerView,
  SettingsView,
  SubscriptionRow,
} from "@/lib/commerce";
import type { ListQuery } from "@/services/admin/_components/commerce";
export const product: ProductView = {
  id: "0195aa00-1111-7111-8111-111111111111",
  name: "에센셜 코튼 티셔츠",
  slug: "essential-cotton-tee",
  description: "매일 편안하게 입는 코튼 티셔츠",
  categoryId: null,
  status: "active",
  statusLabel: "판매 중",
  images: [],
  detail: emptyProductDetail(),
  createdLabel: kstCompactDateTime(new Date("2026-10-14T09:00:00+09:00")),
  priceLabel: formatPriceRange([29000]),
  skus: [
    {
      id: "0195aa00-2222-7222-8222-222222222222",
      code: "TEE-BLACK-M",
      options: [
        { name: "색상", value: "블랙" },
        { name: "사이즈", value: "M" },
      ],
      optionLabel: formatOptions([
        { name: "색상", value: "블랙" },
        { name: "사이즈", value: "M" },
      ]),
      price: 29000,
      priceLabel: formatMoney(29000),
      onHand: 24,
      reserved: 3,
      available: 21,
      active: true,
    },
  ],
};
export const inventory: InventoryView = {
  ...product.skus[0],
  productId: product.id,
  productName: product.name,
};
export const payment: PaymentView = {
  id: "0195aa00-4444-7444-8444-444444444444",
  orderId: "0195aa00-3333-7333-8333-333333333333",
  displayOrderNumber: formatOrderNumber(
    "order-0195aa00-3333-7333-8333-333333333333",
  ),
  providerOrderId: "order-0195aa00-3333-7333-8333-333333333333",
  status: "done",
  statusLabel: "결제 완료",
  amount: 58000,
  amountLabel: formatMoney(58000),
  refundedAmount: 0,
  refundedLabel: "0원",
  refundableAmount: 58000,
  mode: "test",
  method: "카드",
  receiptUrl: null,
  lastError: null,
  pendingRefundId: null,
  createdLabel: kstCompactDateTime(new Date("2026-10-14T10:00:00+09:00")),
};
export const order: OrderView = {
  id: payment.orderId,
  number: payment.providerOrderId,
  displayNumber: formatOrderNumber(
    "order-0195aa00-3333-7333-8333-333333333333",
  ),
  customerEmail: "customer@example.test",
  status: "confirmed",
  statusLabel: "주문 확인",
  paymentStatus: "paid",
  paymentLabel: "결제 완료",
  fulfillmentStatus: "unfulfilled",
  fulfillmentLabel: "발송 전",
  total: 58000,
  totalLabel: formatMoney(58000),
  createdLabel: kstCompactDateTime(new Date("2026-10-14T10:00:00+09:00")),
  expiresLabel: kstCompactDateTime(new Date("2026-10-14T10:30:00+09:00")),
  subtotalLabel: formatMoney(58000),
  shippingFee: 0,
  shippingLabel: "0원",
  address: {
    name: "샘플 고객",
    phone: "010-0000-0000",
    postalCode: "00000",
    address: "스토리북 예시 주소",
    detail: "101호",
    memo: "문 앞에 놓아주세요",
  },
  items: [
    {
      id: "0195aa00-5555-7555-8555-555555555555",
      skuId: inventory.id,
      name: product.name,
      skuCode: inventory.code,
      optionLabel: inventory.optionLabel,
      unitPrice: inventory.price,
      priceLabel: inventory.priceLabel,
      quantity: 2,
      refundedQuantity: 0,
      refundableQuantity: 2,
      image: null,
    },
  ],
  payment,
  refunds: [],
  shipment: null,
  history: [
    {
      id: "history-1",
      action: "결제 승인",
      createdLabel: kstCompactDateTime(new Date("2026-10-14T10:00:00+09:00")),
    },
  ],
};
export const dashboard: DashboardView = {
  products: 24,
  orders: 128,
  grossLabel: "5,824,000원",
  netLabel: "5,679,000원",
  refundedLabel: "145,000원",
  lowStock: 3,
  needsReview: 2,
  recent: [order],
};
export const customer: CustomerView = {
  id: "story-customer",
  name: "샘플 고객",
  email: "customer@example.test",
  emailVerified: true,
  createdLabel: kstCompactDateTime(new Date("2026-10-12T14:20:00+09:00")),
};
export const settings: SettingsView = {
  shippingFeeLabel: "3,000원",
  freeShippingThresholdLabel: "50,000원",
  name: "샘플 스토어",
  mode: "test",
  shippingFee: 3000,
  freeShippingThreshold: 50000,
  reservationMinutes: 30,
  paymentReady: false,
  notificationReady: false,
  notificationChannel: "sms",
  databaseReady: true,
  storageReady: true,
  appUrl: "https://shop.example.test",
};
const subscriptionOf = (
  item: ProductView,
  skuIndex: number,
  patch: Partial<SubscriptionRow> & { nextOn: string; weeks: number },
): SubscriptionRow => {
  const sku = item.skus[skuIndex] ?? item.skus[0];
  const quantity = patch.quantity ?? 1;
  const total = sku.price * quantity;
  return {
    id: `subscription-${item.id}-${patch.nextOn}`,
    productId: item.id,
    name: item.name,
    optionLabel: sku.optionLabel,
    image: item.images[0] ?? null,
    quantity,
    total,
    totalLabel: formatMoney(total),
    status: "active",
    statusLabel: "받는 중",
    skipped: false,
    cardLabel: "예시카드 끝자리 0000",
    customerEmail: customer.email,
    endReason: "",
    createdLabel: kstCompactDateTime(new Date("2026-12-04T09:00:00+09:00")),
    ...schedule(patch.nextOn, patch.weeks),
    ...patch,
  };
};
export const subscription = subscriptionOf(product, 0, {
  nextOn: "2027-01-15",
  weeks: 4,
});
/** 정기배송으로 받을 수 있는 견본 상품. 상품을 바꿔도 스토리가 깨지지 않게 이름으로 고르지 않는다. */
const foods = sampleData.products.filter(({ detail }) => isFood(detail));
const foodAt = (index: number) => foods[index % foods.length] ?? product;
/** 소개 화면에 쓰는 정기배송 목록. */
export const sampleSubscriptions: SubscriptionRow[] = [
  subscriptionOf(foodAt(0), 1, { nextOn: "2027-01-08", weeks: 4 }),
  subscriptionOf(foodAt(1), 0, {
    nextOn: "2027-01-12",
    weeks: 2,
    quantity: 2,
    customerEmail: "guest-2@example.test",
  }),
  subscriptionOf(foodAt(2), 1, {
    nextOn: "2027-02-05",
    weeks: 4,
    skipped: true,
    customerEmail: "guest-3@example.test",
  }),
  subscriptionOf(foodAt(4), 0, {
    nextOn: "2027-01-03",
    weeks: 6,
    status: "past_due",
    statusLabel: "결제 확인 필요",
    customerEmail: "guest-4@example.test",
  }),
];

/** 견본 상점을 채운 화면. 관리자 화면을 소개용으로 찍을 때도 쓴다: `parameters: { apiMock: { data: sampleStore } }` */
export const sampleStore = {
  products: sampleData.products.map((item) => ({
    ...item,
    createdLabel: product.createdLabel,
  })),
  categories: sampleData.categories,
  storefront: {
    banners: sampleData.home.banners.map(({ products, ...banner }) => ({
      ...banner,
      productIds: products.map((item) => item.id),
    })),
    collections: sampleData.home.collections.map(
      ({ products, ...section }) => ({
        ...section,
        productIds: products.map((item) => item.id),
      }),
    ),
    subscribe: sampleData.home.subscribe,
    ps: sampleData.home.ps,
  },
  cart: {},
};
export function listQuery<T>(
  items: T[],
  state: "ready" | "loading" | "error" = "ready",
): ListQuery<T> {
  return {
    data: {
      items,
      total: items.length,
      page: 1,
      limit: 10,
      totalPages: items.length ? 1 : 0,
    },
    isLoading: state === "loading",
    isFetching: false,
    isSuccess: state === "ready",
    isError: state === "error",
    error: state === "error" ? "데이터를 불러오지 못했습니다." : null,
  };
}
