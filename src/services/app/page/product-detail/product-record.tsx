"use client";
import type { ProductView } from "@/lib/commerce";
import { isFood } from "@/lib/feeding";
import { petInfo } from "@/lib/shop-info";
import type { Portion } from "@/services/app/_components/use-plan";
import { FeedingStory } from "@/services/app/_components/feeding-story";
import {
  OneDogNote,
  TrialNotes,
} from "@/services/app/_components/trial-record";
import { useCatalog } from "@/services/app/state/catalog";

/** 이 상품의 기록. 먹는 것이면 정기배송 셈이 옆에 붙고, 쓰는 것이면 날짜와 글만 나온다. */
export function ProductRecord({
  product,
  portion,
}: {
  product: ProductView;
  portion: Portion;
}) {
  const rules = useCatalog((s) => s.home.suspend()).data?.subscribe;
  const { trial } = product.detail;
  if (rules && isFood(product.detail))
    return (
      <FeedingStory
        key={product.id}
        products={[product]}
        rules={rules}
        portion={portion}
      />
    );
  if (!trial.notes.length) return null;
  return (
    <section className="do-used" data-photo={trial.image ? true : undefined}>
      {trial.image && (
        <img
          src={trial.image.url}
          width={trial.image.width}
          height={trial.image.height}
          alt={`${petInfo.name}와 ${product.name}`}
          loading="lazy"
        />
      )}
      <div>
        <h2>{petInfo.name}가 써 본 날</h2>
        <TrialNotes trial={trial} />
        <OneDogNote />
      </div>
    </section>
  );
}
