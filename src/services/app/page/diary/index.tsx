"use client";
import { Suspense } from "react";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { storefrontText as text } from "@/lib/ui-text";
import { ShopFooter } from "@/services/app/_components/shop-footer";
import { DiaryList } from "./diary-list";

export default function Diary() {
  return (
    <AppScreen>
      <main className="shop-section do-diary">
        <h1 className="shop-page-title">{text.pages.diary}</h1>
        <Suspense
          fallback={
            <p className="shop-loading" role="status">
              기록을 불러오는 중…
            </p>
          }
        >
          <DiaryList />
        </Suspense>
      </main>
      <ShopFooter />
    </AppScreen>
  );
}
