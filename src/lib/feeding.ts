import type { ProductDetail, SkuOption, SkuView } from "@/lib/commerce";

export type Feeding = ProductDetail["feeding"];
/** 몸무게를 넣는 칸이 받는 범위(kg). 급여표에 없는 몸무게는 셈하지 않고 그렇다고 알린다. */
export const KG = { min: 1, max: 60, step: 0.5 };
/** 달력에 보여 주는 여섯 주. */
export const CALENDAR_DAYS = 42;
/** 한 번에 받는 봉지 수의 위쪽 끝. */
export const MAX_PACKS = 9;

export const unitOf = (feeding: Feeding) =>
  feeding.basis === "day" ? "g" : "개";
export const isFood = (detail: ProductDetail) =>
  detail.feeding.guide.length > 0;

/** 급여표에서 이 몸무게의 양을 읽는다. 표에 적힌 몸무게 사이는 곧게 잇고, 표 밖이면 null. */
function amountFor({ basis, guide }: Feeding, kg: number): number | null {
  const rows = guide.toSorted((a, b) => a.kg - b.kg);
  const upper = rows.findIndex((row) => kg <= row.kg);
  if (upper < 0 || kg < (rows[0]?.kg ?? Infinity)) return null;
  const high = rows[upper];
  const low = rows[upper - 1] ?? high;
  const part = high.kg === low.kg ? 0 : (kg - low.kg) / (high.kg - low.kg);
  const amount = low.amount + (high.amount - low.amount) * part;
  // 간식 개수는 아래로 맞춘다. 반올림하면 권장보다 많아질 수 있다.
  return basis === "day"
    ? Math.round(amount)
    : Math.max(1, Math.floor(amount + 1e-9));
}

/** 하루에 먹는 양과 한 번에 주는 양. 급여표에 없는 몸무게면 null. */
export function dailyFor(
  feeding: Feeding,
  kg: number,
  times: number,
): { day: number; once: number } | null {
  const amount = amountFor(feeding, kg);
  if (!amount) return null;
  const count = Math.min(Math.max(1, Math.round(times)), feeding.maxTimes);
  return feeding.basis === "day"
    ? { day: amount, once: Math.round(amount / count) }
    : { day: amount * count, once: amount };
}

/** 옵션의 "1.6kg", "400g", "30개"에서 한 봉지의 양을 읽는다. 단위가 급여표와 다르면 null. */
export function packAmount(
  options: SkuOption[],
  unit: "g" | "개",
): number | null {
  for (const { value } of options) {
    const found = /(\d+(?:\.\d+)?)\s*(kg|g|개)/i.exec(value);
    if (!found) continue;
    const kind = found[2].toLowerCase();
    if ((kind === "개") !== (unit === "개")) continue;
    const amount = Math.round(Number(found[1]) * (kind === "kg" ? 1000 : 1));
    if (amount > 0) return amount;
  }
  return null;
}

export type Supply = {
  /** 한 번에 받는 봉지 수. */
  packs: number;
  /** 받은 것을 다 먹는 데 걸리는 날. */
  days: number;
  /** 받는 주기(주). */
  weeks: number;
};

export const lasts = (pack: number, day: number, packs = 1) =>
  Math.floor((pack * packs) / day);

/** 이 주기를 버티는 가장 적은 봉지 수. 아홉 봉지로도 모자라면 null. */
export function supplyFor(
  pack: number,
  day: number,
  weeks: number,
): Supply | null {
  if (pack <= 0 || day <= 0) return null;
  const packs = Math.max(1, Math.ceil((weeks * 7 * day) / pack));
  if (packs > MAX_PACKS) return null;
  return { packs, days: lasts(pack, day, packs), weeks };
}

/**
 * 떨어지기 전에 다음 것이 오는 주기를 고른다. 가장 짧은 주기를 버티는 만큼만 받고, 그 양으로 갈 수 있는
 * 가장 긴 주기를 권한다. 아홉 봉지로도 모자라면 이 용량으로는 권하지 않는다(null).
 */
export function recommend(
  pack: number,
  day: number,
  weeks: readonly number[],
): Supply | null {
  const order = weeks.toSorted((a, b) => a - b);
  const least = order.length ? supplyFor(pack, day, order[0]) : null;
  return (
    least && {
      ...least,
      weeks: order.findLast((week) => week * 7 <= least.days) ?? order[0],
    }
  );
}

/** 다음 것이 오는 날 남아 있는 날수. */
export const spare = (days: number, weeks: number) => days - weeks * 7;

/** 한 봉지로 가장 짧은 주기를 버티는 작은 용량. 없으면 살 수 있는 가장 큰 용량. */
export function bestPack(
  skus: SkuView[],
  feeding: Feeding,
  day: number,
  weeks: readonly number[],
): SkuView | undefined {
  const unit = unitOf(feeding);
  const packs = skus
    .filter((sku) => sku.active && sku.available > 0)
    .map((sku) => ({ sku, amount: packAmount(sku.options, unit) ?? 0 }))
    .filter(({ amount }) => amount > 0)
    .sort((a, b) => a.amount - b.amount);
  const shortest = Math.min(...weeks) * 7;
  return (
    packs.find(({ amount }) => lasts(amount, day) >= shortest) ?? packs.at(-1)
  )?.sku;
}
