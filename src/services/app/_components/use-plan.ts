"use client";
import { useState } from "react";
import { chargeFor, type ProductView, type SkuView } from "@/lib/commerce";
import {
  bestPack,
  dailyFor,
  packAmount,
  recommend,
  supplyFor,
  unitOf,
} from "@/lib/feeding";
import { petInfo } from "@/lib/shop-info";
import type { StorefrontView } from "@/lib/storefront";

export type PlanStart = {
  productId?: string;
  skuId?: string;
  kg?: number;
  times?: number;
  weeks?: number;
};
/** 몸무게와 하루 횟수로 받는 주기를 셈한다. 홈, 상세, 정기배송 화면이 같은 셈을 쓴다. */
export function usePlan(
  products: ProductView[],
  rules: StorefrontView["subscribe"],
  start: PlanStart = {},
) {
  const [productId, setProductId] = useState(start.productId);
  const [skuId, setSkuId] = useState(start.skuId);
  const [kg, setKg] = useState(start.kg ?? petInfo.kg);
  const [times, setTimes] = useState(start.times ?? 2);
  // 손으로 고르지 않으면 셈한 주기를 따라간다. 양이 바뀌면 다시 권한다.
  const [picked, setPicked] = useState(start.weeks);
  const product = products.find(({ id }) => id === productId) ?? products[0];
  if (!product) return null;

  const { feeding } = product.detail;
  const unit = unitOf(feeding);
  const count = Math.min(times, feeding.maxTimes);
  const daily = dailyFor(feeding, kg, count);
  const packOf = (sku: SkuView) => packAmount(sku.options, unit) ?? 0;
  const sku =
    product.skus.find(({ id }) => id === skuId) ??
    (daily
      ? bestPack(product.skus, feeding, daily.day, rules.weeks)
      : undefined) ??
    product.skus[0];
  const pack = sku ? packOf(sku) : 0;
  const best = daily && recommend(pack, daily.day, rules.weeks);
  const supply =
    (daily &&
      picked &&
      rules.weeks.includes(picked) &&
      supplyFor(pack, daily.day, picked)) ||
    best;
  const inStock = Boolean(
    sku && supply && sku.active && sku.available >= supply.packs,
  );
  return {
    product,
    sku,
    unit,
    kg,
    times: count,
    daily,
    pack,
    best,
    supply,
    inStock,
    charge:
      sku && supply
        ? chargeFor(sku.price, supply.packs, rules.discount, rules.shipping)
        : null,
    /** 이 주기를 이 용량으로 받을 수 있는지. */
    canPick: (weeks: number) =>
      Boolean(daily && supplyFor(pack, daily.day, weeks)),
    setProduct(id: string) {
      setProductId(id);
      setSkuId(undefined);
      setPicked(undefined);
    },
    setSku(id: string) {
      setSkuId(id);
      setPicked(undefined);
    },
    setKg(value: number) {
      setKg(value);
      setPicked(undefined);
    },
    setTimes(value: number) {
      setTimes(value);
      setPicked(undefined);
    },
    setWeeks: setPicked,
  };
}
export type Plan = NonNullable<ReturnType<typeof usePlan>>;

/** 셈한 그대로 정기배송 화면을 여는 주소. */
export const planHref = ({ product, sku, kg, times, supply }: Plan) =>
  `/subscribe?${new URLSearchParams({
    product: product.id,
    ...(sku ? { sku: sku.id } : {}),
    kg: String(kg),
    times: String(times),
    ...(supply ? { weeks: String(supply.weeks) } : {}),
  })}`;
