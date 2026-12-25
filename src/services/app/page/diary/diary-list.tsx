"use client";
import Link from "next/link";
import { useState } from "react";
import { ALL_PRODUCTS } from "@/lib/catalog-query";
import type { ProductView } from "@/lib/commerce";
import { Button } from "@/lib/components/ui/button";
import { EmptyState } from "@/lib/components/ui/empty-state";
import { isFood } from "@/lib/feeding";
import { storefrontText as text } from "@/lib/ui-text";
import { fromPrice } from "@/services/app/_components/product-card";
import { QuickAdd } from "@/services/app/_components/quick-add";
import {
  MealDays,
  OneDogNote,
  TrialNotes,
} from "@/services/app/_components/trial-record";
import { useCatalog } from "@/services/app/state/catalog";

type Kind = "all" | "food" | "goods";
const KINDS: { id: Kind; label: string }[] = [
  { id: "all", label: "전체" },
  { id: "food", label: "먹은 것" },
  { id: "goods", label: "쓴 것" },
];

/** 상품마다 한 편. 먹은 것은 달력이, 쓴 것은 날짜와 글이 보인다. 먹은 것부터, 최근에 적은 것이 앞에 온다. */
export function DiaryList() {
  const { products, open } = useCatalog((s) => ({
    products: s.list.suspend(ALL_PRODUCTS).data.items,
    open: s.home.suspend().data?.subscribe.open,
  }));
  const [kind, setKind] = useState<Kind>("all");
  const last = ({ detail: { trial } }: ProductView) =>
    trial.notes.at(-1)?.on ?? trial.from;
  const written = products
    .filter(({ detail: { trial } }) => trial.from || trial.notes.length)
    .toSorted(
      (a, b) =>
        Number(isFood(b.detail)) - Number(isFood(a.detail)) ||
        last(b).localeCompare(last(a)),
    );
  const shown = written.filter(
    ({ detail }) => kind === "all" || isFood(detail) === (kind === "food"),
  );
  if (!written.length) return <EmptyState title="아직 적은 기록이 없어요." />;
  return (
    <>
      <div className="do-diary-head">
        <div className="shop-filters" role="group" aria-label="기록 거르기">
          {KINDS.map(({ id, label }) => (
            <Button
              key={id}
              variant="plain"
              size="none"
              aria-pressed={kind === id}
              onClick={() => setKind(id)}
            >
              {label}
            </Button>
          ))}
        </div>
        <OneDogNote />
      </div>
      <ul className="do-entries">
        {shown.map((product) => {
          const { trial, sponsored } = product.detail;
          const image = trial.image ?? product.images[0];
          return (
            <li key={product.id}>
              <Link
                href={`/products/${product.id}`}
                className="do-shot"
                aria-hidden="true"
                tabIndex={-1}
              >
                {image && (
                  <img
                    src={image.thumb ?? image.url}
                    width={image.width}
                    height={image.height}
                    alt=""
                    loading="lazy"
                  />
                )}
              </Link>
              <div>
                <h2>{trial.text || product.name}</h2>
                <p className="do-entry-product">
                  <Link href={`/products/${product.id}`}>{product.name}</Link>
                  <span>{fromPrice(product)}</span>
                  {sponsored && <span>{text.sponsored}</span>}
                </p>
                <MealDays trial={trial} />
                <TrialNotes trial={trial} />
                <p className="do-entry-actions">
                  <QuickAdd product={product} className="do-more">
                    담기
                  </QuickAdd>
                  {open && isFood(product.detail) && (
                    <Link
                      className="do-more"
                      href={`/subscribe?product=${product.id}`}
                    >
                      {text.pages.subscribe}
                    </Link>
                  )}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
