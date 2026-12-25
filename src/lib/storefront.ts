import { z } from "zod";
import type { ImageAsset } from "@/lib/image";
import {
  imageSchema,
  entityId,
  subscribeSchema,
  type ProductView,
  type CategoryView,
  type SubscribeRules,
} from "@/lib/commerce";
// Keep links inside this shop; reject protocol-relative and script URLs.
export const storefrontHref = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) => /^\/(?!\/)/.test(value) && !/[\\\u0000-\u0020]/.test(value),
    "쇼핑몰 내부 주소를 입력해주세요.",
  );
/** 첫 화면의 배너 하나 곁에 세로로 붙는 상품 수. */
export const PICKS = 4;
const emptyRules = () => subscribeSchema.parse({});
export const storefrontSchema = z.object({
  banners: z
    .array(
      z.object({
        image: imageSchema,
        /** 휴대폰에서 보여 줄 세로 사진(4:5). 비우면 가로 사진을 쓴다. */
        mobileImage: imageSchema.optional(),
        alt: z.string().trim().min(1).max(160),
        href: storefrontHref,
        enabled: z.boolean(),
        /** 곁에 놓인 물건의 이름. 배너를 고르는 단추에 나온다. */
        title: z.string().trim().max(20).optional(),
        /** 편지의 한 줄. 사진 위에 나온다. */
        text: z.string().trim().max(60).optional(),
        /** 사진 곁에 세로로 붙는 상품. */
        productIds: z.array(entityId).max(PICKS).default([]),
      }),
    )
    .max(12)
    .default([]),
  collections: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(80),
        productIds: z.array(entityId).max(24),
        /** 상품과 함께 놓는 큰 사진. 비우면 상품만 나온다. */
        image: imageSchema.optional(),
      }),
    )
    .max(24)
    .default([]),
  subscribe: subscribeSchema.default(emptyRules),
  /** 편지 끝의 추신. 하단에 나온다. 비우면 나오지 않는다. */
  ps: z.string().trim().max(80).default(""),
});
export type StorefrontInput = z.infer<typeof storefrontSchema>;
export type StorefrontView = {
  name: string;
  banners: (Omit<StorefrontInput["banners"][number], "productIds"> & {
    products: ProductView[];
  })[];
  collections: {
    title: string;
    image?: ImageAsset;
    products: ProductView[];
  }[];
  categories: CategoryView[];
  /** `ready` 가 false 면 카드 등록을 아직 받을 수 없다. */
  subscribe: SubscribeRules & {
    ready: boolean;
    shipping: { fee: number; freeFrom: number };
  };
  ps: string;
};
export const emptyStorefront = (): StorefrontInput =>
  storefrontSchema.parse({});
