import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { emptyProductDetail, type ProductView } from "@/lib/commerce";
import type { StorefrontView } from "@/lib/storefront";
const state = vi.hoisted(() => ({
  home: {} as StorefrontView,
  products: [] as ProductView[],
}));
vi.mock("@/services/app/state/catalog", () => ({
  useCatalog: (select: (state: unknown) => unknown) =>
    select({
      home: { suspend: () => ({ data: state.home }) },
      list: { suspend: () => ({ data: { items: state.products } }) },
    }),
}));
import { sampleData } from "@/lib/sample-shop";
import { emptyStorefront } from "@/lib/storefront";
import { HomeContent } from "@/services/app/page/home/content";
vi.mock("@/services/app/state/cart", () => ({
  useCart: (select: (state: unknown) => unknown) =>
    select({ isSaving: false, actions: {} }),
}));

/** 견본 상품이 바뀌어도 되게 여섯 개를 채우고, 첫 상품만 열흘 먹인 사료로 만든다. */
const shown: ProductView[] = Array.from({ length: 6 }, (_, index) => {
  const base = sampleData.products[index % sampleData.products.length];
  const detail = emptyProductDetail();
  return {
    ...base,
    id: `product-${index}`,
    detail: index
      ? detail
      : {
          ...detail,
          feeding: {
            ...detail.feeding,
            guide: [
              { kg: 1, amount: 50 },
              { kg: 40, amount: 400 },
            ],
          },
          trial: {
            ...detail.trial,
            from: "2026-11-02",
            meals: Array.from({ length: 10 }, () => "all" as const),
          },
        },
  };
});

it("puts the portrait with its four products before the rest, and omits the stage without banners", () => {
  state.products = shown;
  const image = { url: "/test-banner.webp", width: 1920, height: 1080 };
  const { subscribe } = sampleData.home;
  state.home = {
    ...emptyStorefront(),
    name: "Shop",
    subscribe,
    banners: [
      {
        image,
        mobileImage: { ...image, url: "/test-banner-m.webp" },
        alt: "Registered banner",
        href: "/products",
        enabled: true,
        products: shown.slice(0, 4),
      },
    ],
    collections: [],
    categories: [
      {
        id: "category",
        name: "Registered category",
        slug: "category",
        image: null,
      },
    ],
  };
  const render = () => renderToStaticMarkup(createElement(HomeContent));
  const html = render();
  const [stage] = html.split('aria-label="상품 카테고리"');
  expect(stage).toContain('aria-label="스토어 배너"');
  expect(stage).toContain('alt="Registered banner"');
  expect(stage).toContain('srcSet="/test-banner-m.webp"');
  for (const { name } of shown.slice(0, 4))
    expect(stage).toContain(`aria-label="${name} 담기"`);
  // 먹는 상품이 있으면 기록과 주기 셈이 함께 나온다.
  expect(html).toContain("우리 아이는 며칠 먹을까요?");
  state.home.banners = [];
  const empty = render();
  expect(empty).not.toContain("do-stage");
  // 진열이 없으면 전체 상품이 그 자리를 채운다.
  expect(empty.match(/class="do-card"/g)).toHaveLength(shown.length);
  expect(empty).toContain("Registered category");
});

it("hides the plan when the shop stops taking new deliveries", () => {
  state.home.subscribe = { ...state.home.subscribe, open: false };
  const html = renderToStaticMarkup(createElement(HomeContent));
  expect(html).toContain("그릇을 다 비웠어요");
  expect(html).not.toContain("우리 아이는 며칠 먹을까요?");
});
