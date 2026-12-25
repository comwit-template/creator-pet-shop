import { expect, it } from "vitest";
import type { SkuView } from "@/lib/commerce";
import { sampleData } from "@/lib/sample-shop";
import {
  bestPack,
  dailyFor,
  lasts,
  MAX_PACKS,
  packAmount,
  recommend,
  spare,
  supplyFor,
  type Feeding,
} from "@/lib/feeding";

const WEEKS = [2, 3, 4, 6];
const meal: Feeding = {
  basis: "day",
  maxTimes: 4,
  // 표를 뒤섞어 적어도 몸무게 순으로 읽는다.
  guide: [
    { kg: 10, amount: 150 },
    { kg: 2, amount: 50 },
    { kg: 5, amount: 90 },
  ],
};
const treat: Feeding = {
  basis: "once",
  maxTimes: 2,
  guide: [
    { kg: 3, amount: 1 },
    { kg: 10, amount: 2 },
  ],
};
const option = (value: string) => [{ name: "용량", value }];

it("reads the daily amount of a weight and joins the rows between", () => {
  expect(dailyFor(meal, 2, 2)).toEqual({ day: 50, once: 25 });
  expect(dailyFor(meal, 5, 3)).toEqual({ day: 90, once: 30 });
  expect(dailyFor(meal, 7.5, 2)).toEqual({ day: 120, once: 60 });
  expect(dailyFor(meal, 10, 1)).toEqual({ day: 150, once: 150 });
});

it("splits a meal by the number of times without changing the day", () => {
  const days = [1, 2, 3, 4].map((times) => dailyFor(meal, 5, times)!.day);
  expect(new Set(days)).toEqual(new Set([90]));
});

it("multiplies treats by the number of times, rounds down and stops at the limit", () => {
  expect(dailyFor(treat, 9.5, 1)).toEqual({ day: 1, once: 1 });
  expect(dailyFor(treat, 10, 2)).toEqual({ day: 4, once: 2 });
  expect(dailyFor(treat, 10, 5)).toEqual({ day: 4, once: 2 });
});

it("gives no amount for a weight outside the table or an empty table", () => {
  expect(dailyFor(meal, 1.5, 2)).toBeNull();
  expect(dailyFor(meal, 10.5, 2)).toBeNull();
  expect(dailyFor({ ...meal, guide: [] }, 5, 2)).toBeNull();
});

it.each([
  ["1.6kg", "g", 1600],
  ["400g", "g", 400],
  ["2 KG", "g", 2000],
  ["30개", "개", 30],
  ["30개", "g", null],
  ["1.6kg", "개", null],
  ["큰 것", "g", null],
] as const)("reads %s as %s", (value, unit, amount) => {
  expect(packAmount(option(value), unit)).toBe(amount);
});

it.each([
  // 봉지, 하루 양 → 봉지 수, 가는 날, 권하는 주기
  [1600, 100, 1, 16, 2],
  [1600, 114, 1, 14, 2], // 14.03일. 꼭 두 주
  [1600, 115, 2, 27, 3], // 13.9일이라 한 봉지로는 모자란다
  [4000, 110, 1, 36, 4],
  [4000, 96, 1, 41, 4],
  [4000, 95, 1, 42, 6],
  [4000, 40, 1, 100, 6],
])(
  "plans %ig at %ig a day as %i pack(s), %i days, every %i weeks",
  (pack, day, packs, days, weeks) => {
    expect(recommend(pack, day, WEEKS)).toEqual({ packs, days, weeks });
  },
);

it("always delivers before the food runs out and never sends a pack too many", () => {
  for (let pack = 200; pack <= 6000; pack += 170)
    for (let day = 5; day <= 600; day += 7)
      for (const weeks of WEEKS) {
        const plan = supplyFor(pack, day, weeks);
        if (!plan) {
          expect(MAX_PACKS * pack).toBeLessThan(weeks * 7 * day);
          continue;
        }
        expect(spare(plan.days, weeks)).toBeGreaterThanOrEqual(0);
        if (plan.packs > 1)
          expect(lasts(pack, day, plan.packs - 1)).toBeLessThan(weeks * 7);
      }
});

it("recommends only the intervals the shop offers and refuses more than nine packs", () => {
  expect(recommend(4000, 110, [6, 3])).toEqual({
    packs: 1,
    days: 36,
    weeks: 3,
  });
  expect(recommend(400, 300, WEEKS)).toBeNull();
  expect(recommend(400, 300, [])).toBeNull();
  expect(recommend(0, 100, WEEKS)).toBeNull();
});

it("starts from the smallest pack that lasts, skipping sold-out sizes", () => {
  const size = (id: string, value: string): SkuView => ({
    ...sampleData.products[0].skus[0],
    id,
    options: option(value),
    active: true,
    available: 5,
  });
  const small = size("small", "1.6kg");
  const large = size("large", "4kg");
  const pick = (day: number, list = [large, small]) =>
    bestPack(list, meal, day, WEEKS)?.id;
  expect(pick(100)).toBe(small.id);
  expect(pick(200)).toBe(large.id);
  expect(pick(900)).toBe(large.id);
  expect(pick(100, [{ ...small, available: 0 }, large])).toBe(large.id);
  expect(pick(100, [])).toBeUndefined();
});
