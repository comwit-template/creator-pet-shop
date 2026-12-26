"use client";
import { Suspense } from "react";
import { sampleShop } from "@/lib/shop-mode";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { storefrontText as text } from "@/lib/ui-text";
import { usePageParams } from "@/lib/use-page-params";
import { ShopFooter } from "@/services/app/_components/shop-footer";
import { MySubscriptions } from "./mine";
import { PlanMaker } from "./plan-maker";

/** 받고 있는 것(다음 결제일, 건너뛰기, 해지)과 새로 시작하기를 한 화면에 둔다. */
export default function Subscribe({ params }: { params?: URLSearchParams }) {
  return (
    <AppScreen>
      <main className="shop-section do-subscribe">
        <h1 className="shop-page-title">{text.pages.subscribe}</h1>
        <Suspense
          fallback={
            <p className="shop-loading" role="status">
              급여표를 불러오는 중…
            </p>
          }
        >
          {params ? <Body params={params} /> : <RouteBody />}
        </Suspense>
      </main>
      <ShopFooter />
    </AppScreen>
  );
}
function RouteBody() {
  return <Body params={usePageParams("/subscribe")} />;
}
const RESULTS: Record<string, string> = {
  paid: "첫 회차 결제 결과는 주문 내역에서, 다음 결제일은 정기배송 내역에서 확인해 주세요.",
  stock: "품절로 정기배송을 시작하지 못했습니다. 결제 금액은 없습니다.",
  declined: "카드 결제에 실패했습니다. 카드 한도와 유효기간을 확인해 주세요.",
  unknown:
    "카드사에 결제 결과를 확인 중입니다. 다시 신청하기 전에 주문 내역을 확인해 주세요.",
  failed:
    "정기배송을 시작하지 못했습니다. 주문 내역을 확인한 뒤 다시 시도해 주세요.",
  canceled: "카드 등록을 취소했습니다. 결제 금액은 없습니다.",
};
function Body({ params }: { params: URLSearchParams }) {
  const key = params.get("result") ?? "";
  const result = !sampleShop && Object.hasOwn(RESULTS, key) && RESULTS[key];
  return (
    <>
      {result && (
        <p className="do-result" role="status">
          {result}
        </p>
      )}
      <MySubscriptions />
      <PlanMaker key={params.toString()} params={params} />
    </>
  );
}
