import type { StorefrontAPI } from "@/services/app/api/storefront";
import { emptyStorefront } from "@/lib/storefront";
import { mockApi } from "../runtime";
export const storefront = {
  find: mockApi<StorefrontAPI["find"]>((db) => {
    const load = (ids: string[] = []) =>
      ids.flatMap((id) =>
        db.products.filter(
          (product) => product.id === id && product.status === "active",
        ),
      );
    const { subscribe, ps } = { ...emptyStorefront(), ...db.storefront };
    return {
      name: db.settings.name,
      banners: db.storefront.banners
        .filter((banner) => banner.enabled)
        .map(({ productIds, ...banner }) => ({
          ...banner,
          products: load(productIds),
        })),
      categories: db.categories,
      collections: db.storefront.collections
        .map(({ productIds, ...section }) => ({
          ...section,
          products: load(productIds),
        }))
        .filter((section) => section.products.length > 0),
      subscribe: {
        ...subscribe,
        ready: true,
        shipping: {
          fee: db.settings.shippingFee,
          freeFrom: db.settings.freeShippingThreshold,
        },
      },
      ps,
    };
  }),
} satisfies StorefrontAPI;
