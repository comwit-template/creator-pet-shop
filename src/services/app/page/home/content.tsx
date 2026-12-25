"use client";
import Link from "next/link";
import { ALL_PRODUCTS } from "@/lib/catalog-query";
import { isFood } from "@/lib/feeding";
import { storefrontText as text } from "@/lib/ui-text";
import { CategoryMark } from "@/services/app/_components/category-mark";
import { FeedingStory } from "@/services/app/_components/feeding-story";
import { ShopFooter } from "@/services/app/_components/shop-footer";
import { useCatalog } from "@/services/app/state/catalog";
import { Collection } from "./collection";
import { PortraitStage } from "./portrait-stage";

export function HomeContent() {
  const { home, products } = useCatalog((s) => ({
    home: s.home.suspend().data,
    products: s.list.suspend(ALL_PRODUCTS).data.items,
  }));
  if (!home) return null;
  const { banners, categories, collections, subscribe } = home;
  // 진열을 아직 정하지 않은 가게도 첫 화면에 상품이 나온다.
  const [first, ...rest] =
    collections.length || !products.length
      ? collections
      : [{ title: text.allProducts, products: products.slice(0, 12) }];
  const menu = categories.length > 0 && (
    <nav aria-label={text.categories} className="shop-categories">
      <Link href="/products">{text.allCategories}</Link>
      {categories.map((category) => (
        <Link key={category.id} href={`/products?category=${category.id}`}>
          <CategoryMark image={category.image} />
          {category.name}
        </Link>
      ))}
    </nav>
  );
  const foods = products.filter((product) => isFood(product.detail));
  return (
    <main className="shop-home">
      {banners.length > 0 && <PortraitStage banners={banners} />}
      {first ? (
        <Collection collection={first}>
          {menu}
          <Link href="/products" className="do-more">
            상품 {products.length}개 모두 보기
          </Link>
        </Collection>
      ) : (
        menu
      )}
      {foods.length > 0 && (
        <FeedingStory products={foods} rules={subscribe} link="diary" />
      )}
      {rest.map((collection, index) => (
        <Collection key={collection.title + index} collection={collection} />
      ))}
      <ShopFooter />
    </main>
  );
}
