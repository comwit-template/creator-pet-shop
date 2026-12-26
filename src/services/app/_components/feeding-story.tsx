"use client";
import Link from "next/link";
import type { ProductView } from "@/lib/commerce";
import { Button } from "@/lib/components/ui/button";
import { petInfo } from "@/lib/shop-info";
import type { StorefrontView } from "@/lib/storefront";
import { storefrontText as text } from "@/lib/ui-text";
import { PlanFields, PlanResult } from "./plan-fields";
import { MealDays, OneDogNote, TrialNotes } from "./trial-record";
import { planHref, usePlan, type Portion } from "./use-plan";

/**
 * 먹여 본 기록에서 정기배송으로. 위는 한 마리가 먹은 날, 아래는 내 강아지가 먹을 날이다.
 * 두 달력이 같은 그림이라 몸무게만 바꾸면 견줘 볼 수 있다.
 */
export function FeedingStory({
  products,
  rules,
  link,
  portion,
}: {
  products: ProductView[];
  rules: StorefrontView["subscribe"];
  /** 기록 아래에 놓는 길. 상세에서는 이미 그 상품이라 기록 화면으로 보내지 않는다. */
  link?: "diary";
  portion?: Portion;
}) {
  const plan = usePlan(products, rules, {}, portion);
  if (!plan) return null;
  const { product } = plan;
  const { trial } = product.detail;
  const eaten = trial.meals.filter((meal) => meal === "all").length;
  return (
    <section className="do-story" aria-label={text.pages.diary}>
      <div className="do-story-record">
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
          <h2>
            {trial.meals.length
              ? `${petInfo.name}는 ${trial.meals.length}일 중 ${eaten}일, 그릇을 다 비웠어요.`
              : trial.text}
          </h2>
          <MealDays trial={trial} />
          <TrialNotes trial={trial} limit={3} />
          <OneDogNote />
          {link && (
            <Link href="/diary" className="do-more">
              기록 모두 보기
            </Link>
          )}
        </div>
      </div>
      {rules.open && (
        <div className="do-story-plan">
          <div>
            <h2>우리 아이는 며칠 먹을까요?</h2>
            <PlanFields plan={plan} products={products} />
          </div>
          <div>
            <PlanResult plan={plan} rules={rules} />
            <Button size="lg" asChild>
              <Link href={planHref(plan)}>정기배송 금액 확인</Link>
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
