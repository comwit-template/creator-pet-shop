import "server-only";
import { z } from "zod";
import { config } from "@/server/config";
import {
  getTossPaymentSetup,
  requireTossPaymentConfiguration,
} from "@/server/toss";
import type { PaymentMode } from "@/lib/commerce";

const paymentSchema = z.object({
  paymentKey: z.string(),
  orderId: z.string(),
  mId: z.string(),
  currency: z.literal("KRW"),
  status: z.enum([
    "READY",
    "IN_PROGRESS",
    "WAITING_FOR_DEPOSIT",
    "DONE",
    "CANCELED",
    "PARTIAL_CANCELED",
    "ABORTED",
    "EXPIRED",
  ]),
  totalAmount: z.number().int().positive(),
  balanceAmount: z.number().int().nonnegative(),
  method: z.string().nullable().optional(),
  approvedAt: z.string().nullable().optional(),
  receipt: z
    .object({
      url: z
        .string()
        .url()
        .refine((value) => value.startsWith("https://")),
    })
    .nullable()
    .optional(),
  cancels: z
    .array(
      z.object({
        transactionKey: z.string(),
        cancelReason: z.string(),
        cancelAmount: z.number().int().positive(),
        cancelStatus: z.string(),
        canceledAt: z.string(),
      }),
    )
    .nullable()
    .optional(),
});
export type TossPayment = z.infer<typeof paymentSchema>;
export class TossError extends Error {
  constructor(
    public readonly code: string,
    public readonly uncertain: boolean,
  ) {
    super(`결제 처리 확인이 필요합니다 (${code}).`);
    this.name = "TossError";
  }
}
/** 결제위젯(`gck`/`gsk`)과 자동결제(`ck`/`sk`)는 토스가 주는 키가 다르다. */
export type PaymentChannel = "widget" | "billing";
const credentials = (channel: PaymentChannel) =>
  channel === "billing"
    ? {
        clientKey: config.TOSS_BILLING_CLIENT_KEY,
        secretKey: config.TOSS_BILLING_SECRET_KEY,
        mid: config.TOSS_BILLING_MID,
        kinds: ["ck", "sk"],
      }
    : {
        clientKey: config.TOSS_CLIENT_KEY,
        secretKey: config.TOSS_SECRET_KEY,
        mid: config.TOSS_MID,
        kinds: ["gck", "gsk"],
      };
export function getPaymentConfiguration(channel: PaymentChannel = "widget"): {
  mode: PaymentMode;
  clientKey: string;
  mid: string;
  appUrl: string;
} {
  const mode = config.PAYMENT_MODE;
  if (mode !== "test" && mode !== "live")
    throw new TossError("INVALID_MODE", false);
  const { clientKey, secretKey, mid, kinds } = credentials(channel);
  if (!clientKey || !secretKey || !mid)
    throw new TossError("PAYMENT_NOT_CONFIGURED", false);
  if (!clientKey.startsWith(`${mode}_`) || !secretKey.startsWith(`${mode}_`))
    throw new TossError("KEY_MODE_MISMATCH", false);
  if (
    !config.APP_URL ||
    (mode === "live" && !config.APP_URL.startsWith("https://"))
  )
    throw new TossError("INVALID_APP_URL", false);
  if (
    !clientKey.startsWith(`${mode}_${kinds[0]}_`) ||
    !secretKey.startsWith(`${mode}_${kinds[1]}_`)
  )
    throw new TossError("KEY_TYPE_MISMATCH", false);
  if (channel === "widget")
    try {
      requireTossPaymentConfiguration();
    } catch {
      throw new TossError("PAYMENT_NOT_CONFIGURED", false);
    }
  return { mode, clientKey: clientKey.trim(), mid, appUrl: config.APP_URL };
}
/** 정기배송 카드를 받을 수 있는지. 키가 없으면 신청 단추 대신 안내를 보여 준다. */
export function billingReady(): boolean {
  try {
    getPaymentConfiguration("billing");
    return true;
  } catch {
    return false;
  }
}
export const getWidgetConfiguration = getTossPaymentSetup;

async function call(
  path: string,
  method: "GET" | "POST",
  mode: PaymentMode,
  channel: PaymentChannel,
  body?: unknown,
  idempotencyKey?: string,
): Promise<unknown> {
  const settings = getPaymentConfiguration(channel);
  if (settings.mode !== mode) throw new TossError("ORDER_MODE_MISMATCH", false);
  let response: Response;
  try {
    response = await fetch(`https://api.tosspayments.com/v1${path}`, {
      method,
      headers: {
        Authorization: `Basic ${Buffer.from(`${credentials(channel).secretKey}:`).toString("base64")}`,
        "Content-Type": "application/json",
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
      // 자동결제 승인은 카드사에 따라 60초까지 걸린다.
      signal: AbortSignal.timeout(path.startsWith("/billing/") ? 60_000 : 8000),
      // The workerd runtime rejects redirect "error" before the request is sent.
      // A redirect comes back as a response and is refused below.
      redirect: "manual",
    });
  } catch {
    throw new TossError("NETWORK_UNKNOWN", true);
  }
  // The provider never redirects these calls. Never follow one, and never read it
  // as a rejection: whether the request took effect is unknown.
  if (
    response.type === "opaqueredirect" ||
    (response.status >= 300 && response.status < 400)
  )
    throw new TossError("NETWORK_UNKNOWN", true);
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const code =
      typeof payload?.code === "string" &&
      /^[A-Z0-9_]{1,80}$/.test(payload.code)
        ? payload.code
        : "PROVIDER_ERROR";
    throw new TossError(
      code,
      response.status >= 500 ||
        response.status === 429 ||
        code === "ALREADY_PROCESSED_PAYMENT",
    );
  }
  return payload;
}
async function request(
  path: string,
  method: "GET" | "POST",
  mode: PaymentMode,
  channel: PaymentChannel,
  body?: unknown,
  idempotencyKey?: string,
): Promise<TossPayment> {
  const parsed = paymentSchema.safeParse(
    await call(path, method, mode, channel, body, idempotencyKey),
  );
  if (
    !parsed.success ||
    parsed.data.mId !== credentials(channel).mid ||
    parsed.data.balanceAmount > parsed.data.totalAmount
  )
    throw new TossError("PROVIDER_RESPONSE_MISMATCH", true);
  return parsed.data;
}
const billingKeySchema = z.object({
  billingKey: z.string().min(1).max(200),
  customerKey: z.string(),
  card: z
    .object({ number: z.string().nullable().optional() })
    .nullable()
    .optional(),
  cardCompany: z.string().nullable().optional(),
});
/** 카드 회사와 끝 네 자리만 남긴다. */
const cardLabel = (company: string, number: string) => {
  const last = number.replaceAll(/[^0-9*]/g, "").slice(-4);
  return [company, last && `끝자리 ${last}`].filter(Boolean).join(" ");
};
export const toss = {
  confirm(
    input: { paymentKey: string; orderId: string; amount: number },
    mode: PaymentMode,
    key: string,
  ) {
    return request("/payments/confirm", "POST", mode, "widget", input, key);
  },
  find(
    paymentKey: string,
    mode: PaymentMode,
    channel: PaymentChannel = "widget",
  ) {
    return request(
      `/payments/${encodeURIComponent(paymentKey)}`,
      "GET",
      mode,
      channel,
    );
  },
  /** 승인 응답을 못 받은 자동결제를 주문번호로 찾는다. 없으면 null. */
  async findByOrder(orderId: string, mode: PaymentMode) {
    try {
      return await request(
        `/payments/orders/${encodeURIComponent(orderId)}`,
        "GET",
        mode,
        "billing",
      );
    } catch (error) {
      if (error instanceof TossError && error.code === "NOT_FOUND_PAYMENT")
        return null;
      throw error;
    }
  },
  cancel(
    paymentKey: string,
    amount: number,
    reason: string,
    mode: PaymentMode,
    key: string,
    channel: PaymentChannel = "widget",
  ) {
    return request(
      `/payments/${encodeURIComponent(paymentKey)}/cancel`,
      "POST",
      mode,
      channel,
      { cancelReason: reason, cancelAmount: amount },
      key,
    );
  },
  /** 카드 등록 창에서 받은 값을 빌링키로 바꾼다. 한 번만 쓸 수 있다. */
  async issueBillingKey(
    input: { authKey: string; customerKey: string },
    mode: PaymentMode,
  ) {
    const parsed = billingKeySchema.safeParse(
      await call(
        "/billing/authorizations/issue",
        "POST",
        mode,
        "billing",
        input,
      ),
    );
    if (!parsed.success || parsed.data.customerKey !== input.customerKey)
      throw new TossError("PROVIDER_RESPONSE_MISMATCH", false);
    return {
      billingKey: parsed.data.billingKey,
      cardLabel: cardLabel(
        parsed.data.cardCompany ?? "",
        parsed.data.card?.number ?? "",
      ),
    };
  },
  charge(
    billingKey: string,
    input: {
      customerKey: string;
      amount: number;
      orderId: string;
      orderName: string;
      customerEmail: string;
    },
    mode: PaymentMode,
    key: string,
  ) {
    return request(
      `/billing/${encodeURIComponent(billingKey)}`,
      "POST",
      mode,
      "billing",
      input,
      key,
    );
  },
};
