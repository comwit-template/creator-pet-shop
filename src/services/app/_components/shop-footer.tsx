"use client";
import { Fragment, Suspense } from "react";
import Link from "next/link";
import { sampleShop } from "@/lib/shop-mode";
import { shopInfo } from "@/lib/shop-info";
import { storefrontText as text } from "@/lib/ui-text";
import { useCatalog } from "@/services/app/state/catalog";

/** 편지의 끝. 추신은 관리자에서, 가게 정보는 `src/lib/shop-info.ts` 에서 고친다. */
export function ShopFooter() {
  return (
    <footer className="shop-footer">
      <Suspense>
        <Ps />
      </Suspense>
      <nav aria-label="하단 메뉴">
        <Link href="/products">{text.allProducts}</Link>
        <Link href="/diary">{text.pages.diary}</Link>
        <Link href="/subscribe">{text.pages.subscribe}</Link>
        <Link href="/account/orders">{text.pages.orders}</Link>
      </nav>
      {!sampleShop && (
        <>
          <p>
            <a href={`mailto:${shopInfo.email}`}>{shopInfo.email}</a>
            <br />
            {[shopInfo.phone, shopInfo.hours].filter(Boolean).join(" · ")}
            {[
              { name: "인스타그램", href: shopInfo.instagram },
              { name: "유튜브", href: shopInfo.youtube },
            ]
              .filter(({ href }) => Boolean(href))
              .map(({ name, href }) => (
                <Fragment key={name}>
                  <br />
                  <Link href={href} rel="noreferrer" target="_blank">
                    {name}
                  </Link>
                </Fragment>
              ))}
          </p>
          <p>
            {shopInfo.company} · 대표 {shopInfo.owner} · 사업자등록번호{" "}
            {shopInfo.businessNumber}
            <br />
            통신판매업 {shopInfo.mailOrderNumber} · {shopInfo.address}
          </p>
        </>
      )}
    </footer>
  );
}

function Ps() {
  const ps = useCatalog((s) => s.home.suspend()).data?.ps;
  return ps ? (
    <p className="do-ps">
      <span>P.S.</span> {ps}
    </p>
  ) : null;
}
