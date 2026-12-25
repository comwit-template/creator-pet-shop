import { z } from "zod";
import type { ImageAsset } from "@/lib/image";
import { addDays, dayLabel } from "./calendar";

/** 관리자가 고를 수 있는 받는 주기(주). */
export const WEEK_CHOICES = [2, 3, 4, 6] as const;
export const weeksSchema = z
  .number()
  .int()
  .refine(
    (value) => (WEEK_CHOICES as readonly number[]).includes(value),
    "받는 주기를 골라주세요.",
  );
/** 정기배송 규칙. 홈 문서(`storefront_content`)에 함께 저장하고 관리자에서 고친다. */
export const subscribeSchema = z.object({
  /** 끄면 새로 받지 않는다. 이미 받고 있는 것은 계속 간다. */
  open: z.boolean().default(true),
  weeks: z
    .array(weeksSchema)
    .max(4)
    .default([...WEEK_CHOICES]),
  /** 상품 금액에서 깎는 %. 0 이면 화면에 나오지 않는다. */
  discount: z.number().int().min(0).max(50).default(0),
  /** 결제, 건너뛰기, 해지 기준. 신청 단추 위에 나온다. */
  terms: z.string().trim().max(400).default(""),
});
export type SubscribeRules = z.infer<typeof subscribeSchema>;

export const subscriptionInput = z.object({
  skuId: z.string().uuid(),
  quantity: z.number().int().min(1).max(9),
  weeks: weeksSchema,
  /** 화면에서 본 한 번 결제 금액. 서버가 셈한 금액과 다르면 받지 않는다. */
  expectedTotal: z.number().int().positive(),
});
export type SubscriptionInput = z.infer<typeof subscriptionInput>;

export type SubscriptionView = {
  id: string;
  productId: string;
  name: string;
  optionLabel: string;
  image: ImageAsset | null;
  quantity: number;
  weeks: number;
  total: number;
  totalLabel: string;
  status: "active" | "past_due" | "ended";
  /** 다음 결제일 `YYYY-MM-DD`. */
  nextOn: string;
  nextLabel: string;
  /** 그다음 결제일. 건너뛰면 이날이 다음 결제일이 된다. */
  afterLabel: string;
  /** 이번 것을 건너뛰었고 아직 되돌릴 수 있다. */
  skipped: boolean;
  cardLabel: string;
};
/** 관리자 목록의 한 줄. */
export type SubscriptionRow = SubscriptionView & {
  customerEmail: string;
  statusLabel: string;
  endReason: string;
  createdLabel: string;
};
/** 카드 등록 창을 여는 값. 견본은 null 이고 바로 시작한다. */
export type SubscriptionStart = {
  clientKey: string;
  customerKey: string;
  customerEmail: string;
  successUrl: string;
  failUrl: string;
} | null;

export const discounted = (price: number, discount: number) =>
  Math.round((price * (100 - discount)) / 100);

/** 한 번 결제할 금액. 화면, 견본, 서버가 같은 셈을 쓴다. */
export function chargeFor(
  price: number,
  quantity: number,
  discount: number,
  shipping: { fee: number; freeFrom: number },
) {
  const unitPrice = discounted(price, discount);
  const subtotal = unitPrice * quantity;
  const shippingFee = subtotal >= shipping.freeFrom ? 0 : shipping.fee;
  return { unitPrice, subtotal, shippingFee, total: subtotal + shippingFee };
}

/** 다음 결제일과 그다음 날짜의 글자. */
export const schedule = (nextOn: string, weeks: number) => ({
  nextOn,
  nextLabel: dayLabel(nextOn),
  afterLabel: dayLabel(addDays(nextOn, weeks * 7)),
});
