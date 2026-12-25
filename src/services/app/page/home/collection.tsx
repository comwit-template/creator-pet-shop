"use client";
import type { ReactNode } from "react";
import type { StorefrontView } from "@/lib/storefront";
import { ProductCard } from "@/services/app/_components/product-card";

/** 상품 진열. 사진이 있으면 사진 옆에 두 칸씩 놓고, 하나 걸러 사진을 오른쪽에 둔다. */
export function Collection({
  collection: { title, image, products },
  children,
}: {
  collection: StorefrontView["collections"][number];
  /** 제목과 같은 줄 오른쪽에 놓는 것. */
  children?: ReactNode;
}) {
  return (
    <section className="do-collection" data-photo={image ? true : undefined}>
      <header>
        <h2>{title}</h2>
        {children}
      </header>
      {image && (
        <img
          className="do-collection-photo"
          src={image.url}
          width={image.width}
          height={image.height}
          alt=""
          loading="lazy"
        />
      )}
      <ul className="do-grid">
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </section>
  );
}
