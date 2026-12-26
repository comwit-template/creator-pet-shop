"use client";
import Link from "next/link";
import { useState } from "react";
import { ALL_PRODUCTS } from "@/lib/catalog-query";
import {
  addDays,
  addressSchema,
  dayLabel,
  formatMoney,
  todayKst,
} from "@/lib/commerce";
import { Alert } from "@/lib/components/ui/alert";
import { Button } from "@/lib/components/ui/button";
import { Checkbox } from "@/lib/components/ui/checkbox";
import { Label } from "@/lib/components/ui/label";
import { toast } from "@/lib/components/ui/toast";
import { isFood, KG } from "@/lib/feeding";
import { shopInfo } from "@/lib/shop-info";
import { sampleShop } from "@/lib/shop-mode";
import type { StorefrontView } from "@/lib/storefront";
import { useHydrated } from "@/lib/use-hydrated";
import { AddressFields } from "@/services/app/_components/address-fields";
import { PlanFields, PlanResult } from "@/services/app/_components/plan-fields";
import { usePlan, type Plan } from "@/services/app/_components/use-plan";
import { useCatalog } from "@/services/app/state/catalog";
import { useSubscriptions } from "@/services/app/state/subscriptions";
import { useUser } from "@/services/app/state/user";

const within = (raw: string | null, min: number, max: number) => {
  const value = Number(raw);
  return raw && value >= min && value <= max ? value : undefined;
};

export function PlanMaker({ params }: { params: URLSearchParams }) {
  const { home, products } = useCatalog((s) => ({
    home: s.home.suspend().data,
    products: s.list.suspend(ALL_PRODUCTS).data.items,
  }));
  const rules = home?.subscribe;
  const foods = products.filter((product) => isFood(product.detail));
  if (!rules?.open || !foods.length)
    return (
      <div className="shop-empty">
        <p>현재 정기배송 신규 신청을 받지 않습니다.</p>
        <Button size="lg" asChild>
          <Link href="/products">상품 둘러보기</Link>
        </Button>
      </div>
    );
  return (
    <Maker
      foods={foods}
      rules={rules}
      start={{
        productId: params.get("product") ?? undefined,
        skuId: params.get("sku") ?? undefined,
        kg: within(params.get("kg"), KG.min, KG.max),
        times: within(params.get("times"), 1, 5),
        weeks: within(params.get("weeks"), 1, 12),
      }}
    />
  );
}

function Maker({
  foods,
  rules,
  start,
}: {
  foods: Parameters<typeof usePlan>[0];
  rules: StorefrontView["subscribe"];
  start: Parameters<typeof usePlan>[2];
}) {
  const plan = usePlan(foods, rules, start);
  if (!plan) return null;
  return (
    <div className="do-maker">
      <PlanFields plan={plan} products={foods} photos />
      <div className="do-maker-result">
        <PlanResult plan={plan} rules={rules} />
      </div>
      {plan.charge && <Start plan={plan} rules={rules} />}
    </div>
  );
}

/** 결제할 금액과 날짜를 적고 시작한다. 실제 가게에서는 배송지를 받고 카드 등록 창으로 넘어간다. */
function Start({
  plan,
  rules,
}: {
  plan: Plan;
  rules: StorefrontView["subscribe"];
}) {
  const { sku, supply, charge, product, inStock } = plan;
  const me = useUser((s) => s.me.data);
  const { busy, error, actions } = useSubscriptions((s) => ({
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  const [agreed, setAgreed] = useState(false);
  const hydrated = useHydrated();
  if (!sku || !supply || !charge) return null;
  const next = hydrated ? dayLabel(addDays(todayKst(), supply.weeks * 7)) : "";
  return (
    <form
      className="do-start"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!agreed || busy) return;
        let address = null;
        if (!sampleShop) {
          const result = addressSchema.safeParse(
            Object.fromEntries(new FormData(event.currentTarget)),
          );
          if (!result.success) {
            toast.error("연락처와 우편번호 5자리, 배송지를 확인해 주세요.");
            return;
          }
          address = result.data;
        }
        const started = await actions.start(
          {
            skuId: sku.id,
            quantity: supply.packs,
            weeks: supply.weeks,
            expectedTotal: charge.total,
          },
          address,
        );
        if (!started) return;
        setAgreed(false);
        toast.success(
          sampleShop
            ? "체험 일정을 이 브라우저에 저장했습니다."
            : "정기배송을 시작했습니다.",
        );
        document
          .querySelector(".do-mine")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }}
    >
      <dl>
        <div>
          <dt>
            {product.name} {sku.optionLabel}
            {supply.packs > 1 && ` × ${supply.packs}`}
            {rules.discount > 0 && ` · ${rules.discount}% 할인`}
          </dt>
          <dd>{formatMoney(charge.subtotal)}</dd>
        </div>
        <div>
          <dt>배송비</dt>
          <dd>
            {charge.shippingFee ? formatMoney(charge.shippingFee) : "무료"}
          </dd>
        </div>
        <div>
          <dt>
            {supply.weeks}주마다 {sampleShop ? "예상 금액" : "결제"}
          </dt>
          <dd>{formatMoney(charge.total)}</dd>
        </div>
        <div>
          <dt>{sampleShop ? "다음 결제일 (체험)" : "다음 결제일"}</dt>
          <dd>{next}</dd>
        </div>
      </dl>
      {!inStock ? (
        <p role="status">
          재고가 부족합니다. 다른 용량이나 배송 주기를 선택해 주세요.
        </p>
      ) : !rules.ready ? (
        <p role="status">
          현재 정기배송 카드 등록을 지원하지 않습니다. 문의는 {shopInfo.email}로
          보내 주세요.
        </p>
      ) : !me ? (
        <Button size="lg" asChild>
          <Link href="/login">로그인하고 시작하기</Link>
        </Button>
      ) : (
        <>
          {!sampleShop && <AddressFields required />}
          {sampleShop && (
            <p>
              체험 일정은 이 브라우저에만 저장합니다. 실제 신청, 결제, 배송은
              없습니다.
            </p>
          )}
          {rules.terms && (
            <p className="do-fine">
              {sampleShop && "실제 신청 시 적용할 조건 · "}
              {rules.terms}
            </p>
          )}
          <Label className="do-agree">
            <Checkbox
              checked={agreed}
              onCheckedChange={(checked) => setAgreed(checked === true)}
            />
            {sampleShop
              ? "배송 주기와 회차별 예상 금액을 확인했습니다."
              : `${supply.weeks}주마다 ${formatMoney(charge.total)} 자동 결제에 동의합니다.`}
          </Label>
          {error && <Alert tone="destructive">{error}</Alert>}
          <Button size="lg" type="submit" disabled={!agreed || busy}>
            {sampleShop ? "체험 일정 저장" : "카드 등록하고 시작하기"}
          </Button>
        </>
      )}
    </form>
  );
}
