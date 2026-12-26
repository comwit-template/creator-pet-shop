"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Button } from "@/lib/components/ui/button";
import { shopInfo } from "@/lib/shop-info";
import type { StorefrontView } from "@/lib/storefront";
import { storefrontText as text } from "@/lib/ui-text";
import { fromPrice } from "@/services/app/_components/product-card";
import { QuickAdd } from "@/services/app/_components/quick-add";
import { Shot } from "@/services/app/_components/shot";

/**
 * 사진관 초상. 자리, 빛, 강아지는 그대로이고 곁에 놓인 물건만 바뀐다. 물건을 고르면 옆에 붙은 상품 넷도 함께 바뀐다.
 */
export function PortraitStage({
  banners,
}: {
  banners: StorefrontView["banners"];
}) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(0);
  const current = Math.min(index, banners.length - 1);
  const banner = banners[current];

  const choose = (next: number) => {
    setIndex((next + banners.length) % banners.length);
  };

  return (
    <section aria-label={text.banners} className="do-stage">
      <div
        className="do-portrait"
        onTouchStart={({ touches }) => {
          start.current = { x: touches[0].clientX, y: touches[0].clientY };
        }}
        onTouchEnd={({ changedTouches }) => {
          if (!start.current || banners.length < 2) return;
          const x = changedTouches[0].clientX - start.current.x;
          const y = changedTouches[0].clientY - start.current.y;
          if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y) * 1.5)
            choose(current + (x < 0 ? 1 : -1));
        }}
      >
        {banners.map((item, i) => (
          <Link
            key={item.image.url + i}
            href={item.href}
            className="shop-banner"
            data-current={i === current || undefined}
            aria-hidden={i === current ? undefined : true}
            tabIndex={i === current ? undefined : -1}
          >
            <picture>
              {item.mobileImage && (
                <source
                  media="(max-width: 768px)"
                  srcSet={item.mobileImage.url}
                  width={item.mobileImage.width}
                  height={item.mobileImage.height}
                />
              )}
              <img
                src={item.image.url}
                width={item.image.width}
                height={item.image.height}
                alt={item.alt}
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "auto"}
              />
            </picture>
          </Link>
        ))}
        <div className="do-letter">
          <h1>{shopInfo.wordmark}</h1>
          {banner.text && <p key={banner.text}>{banner.text}</p>}
        </div>
      </div>
      {banners.length > 1 && (
        <div className="do-things" role="group" aria-label="곁에 놓인 물건">
          {banners.map((item, i) => (
            <Button
              key={item.image.url + i}
              variant="plain"
              size="none"
              aria-label={item.title || item.alt}
              aria-pressed={i === current}
              onClick={() => choose(i)}
            >
              {item.title || i + 1}
            </Button>
          ))}
        </div>
      )}
      {banner.products.length > 0 && (
        <ul
          className="do-strip"
          key={current}
          aria-label={banner.title ? `${banner.title}와 함께` : undefined}
        >
          {banner.products.map((product) => (
            <li key={product.id}>
              <Link href={`/products/${product.id}`}>
                <Shot image={product.images[0]} eager />
                <span>
                  <b>{product.name}</b>
                  <span>{fromPrice(product)}</span>
                  {product.detail.sponsored && <small>{text.sponsored}</small>}
                </span>
              </Link>
              <QuickAdd product={product} className="do-strip-add">
                담기
              </QuickAdd>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
