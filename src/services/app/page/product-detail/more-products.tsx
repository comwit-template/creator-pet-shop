"use client";
import { ALL_PRODUCTS } from "@/lib/catalog-query";
import type { ProductView } from "@/lib/commerce";
import { ProductCard } from "@/services/app/_components/product-card";
import { useCatalog } from "@/services/app/state/catalog";

const COUNT = 6;

/** 첫 화면에서 이 상품과 한 장면에 놓인 것부터, 모자라면 같은 카테고리와 나머지로 채운다. */
export function MoreProducts({ product }: { product: ProductView }) {
  const { home, items } = useCatalog((s) => ({
    home: s.home.suspend().data,
    items: s.list.suspend(ALL_PRODUCTS).data.items,
  }));
  const scene = home?.banners.find(({ products }) =>
    products.some(({ id }) => id === product.id),
  );
  const near = (item: ProductView) =>
    Number(scene?.products.some(({ id }) => id === item.id) ?? false) * 2 +
    Number(item.categoryId === product.categoryId);
  const others = items
    .filter(({ id }) => id !== product.id)
    .toSorted((a, b) => near(b) - near(a))
    .slice(0, COUNT);
  if (!others.length) return null;
  return (
    <section className="do-collection">
      <header>
        <h2>곁에 두는 것</h2>
      </header>
      <ul className="do-grid">
        {others.map((item) => (
          <li key={item.id}>
            <ProductCard product={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}
