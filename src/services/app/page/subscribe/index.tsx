"use client";
import { Suspense } from "react";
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
  paid: "정기배송을 시작했어요. 첫 봉지를 준비할게요.",
  stock: "그사이 품절되어 시작하지 못했어요. 결제된 것은 없어요.",
  declined:
    "카드 결제가 되지 않았어요. 카드 한도와 유효기간을 확인하고 다시 해 주세요.",
  unknown:
    "카드사의 답을 기다리고 있어요. 다시 누르지 않아도 확인되는 대로 보내 드려요.",
  failed: "시작하지 못했어요. 주문 내역을 확인하고 다시 해 주세요.",
  canceled: "카드 등록을 멈췄어요. 결제된 것은 없어요.",
};
function Body({ params }: { params: URLSearchParams }) {
  const result = RESULTS[params.get("result") ?? ""];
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
