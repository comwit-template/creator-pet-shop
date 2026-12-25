"use client";

import Link from "next/link";
import { formatMoney, type ProductView } from "@/lib/commerce";
import { Skeleton } from "@/lib/components/ui/skeleton";
import { storefrontText as text } from "@/lib/ui-text";
import { Shot } from "./shot";

/** 살 수 있는 가장 싼 옵션의 가격. 옵션마다 값이 다르면 "부터"를 붙인다. */
export function fromPrice({ skus, priceLabel }: ProductView) {
  const prices = skus.filter((sku) => sku.active).map((sku) => sku.price);
  if (!prices.length) return priceLabel;
  const least = Math.min(...prices);
  return formatMoney(least) + (Math.max(...prices) > least ? "부터" : "");
}

/**
 * 상품 카드(목록·홈 공용). 이름과 가격을 위아래로 나눠 옆 상품과 붙어 보이지 않게 한다.
 * 정식 상세 주소로 가는 평범한 `<Link>` 다 — 클릭 액션이 없다. 상세는 detail 모델의 `seed` 가 list 캐시에서 이 항목을 찾아
 * 바로 그린다(state.ai.md → Detail seed).
 */
export function ProductCard({
  product,
  eager,
}: {
  product: ProductView;
  eager?: boolean;
}) {
  const { trial, sponsored } = product.detail;
  const soldOut = product.skus.every((item) => !item.active || !item.available);
  const small = [
    soldOut && "품절",
    trial.meals.length > 0 && `${trial.meals.length}일 먹여 봤어요`,
    sponsored && text.sponsored,
  ].filter((line) => typeof line === "string");
  return (
    <Link href={`/products/${product.id}`} className="do-card">
      <Shot image={product.images[0]} eager={eager} />
      <span className="do-card-text">
        <b>{product.name}</b>
        <span>{fromPrice(product)}</span>
        {small.map((line) => (
          <small key={line}>{line}</small>
        ))}
      </span>
    </Link>
  );
}

/** ProductCard 와 같은 자리·크기의 뼈대. 목록·홈 Suspense fallback 이 쓴다. */
export function ProductCardBones() {
  return (
    <div aria-hidden className="do-card">
      <Skeleton className="aspect-square w-full rounded-none" />
      <span className="do-card-text">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="mt-2 h-4 w-16" />
      </span>
    </div>
  );
}
