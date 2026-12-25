"use server";
import { createAction } from "@/lib/utils";
import {
  storefrontRepository,
  catalogRepository,
  CommerceError,
} from "@/server/repository";
import {
  storefrontSchema,
  emptyStorefront,
  type StorefrontView,
} from "@/lib/storefront";
import {
  commerceAction,
  presentCategory,
  presentProduct,
} from "@/server/commerce";
import { config } from "@/server/config";
import { billingReady } from "@/server/payments";
import { shopSettings } from "@/server/repository/commerce-support";
async function _find(): Promise<StorefrontView> {
  return commerceAction(async () => {
    const raw = await storefrontRepository.find();
    const content = raw
      ? storefrontSchema.parse(JSON.parse(raw))
      : emptyStorefront();
    const load = async (ids: string[]) =>
      (
        await Promise.all(
          [...new Set(ids)].map(async (id) => {
            try {
              return presentProduct(await catalogRepository.findById(id, true));
            } catch (error) {
              if (error instanceof CommerceError && error.code === "NOT_FOUND")
                return null;
              throw error;
            }
          }),
        )
      ).filter((product) => product !== null);
    const collections = await Promise.all(
      content.collections.map(async ({ productIds, ...section }) => ({
        ...section,
        products: await load(productIds),
      })),
    );
    const banners = await Promise.all(
      content.banners
        .filter((banner) => banner.enabled)
        .map(async ({ productIds, ...banner }) => ({
          ...banner,
          products: await load(productIds),
        })),
    );
    const settings = shopSettings();
    return {
      name: config.SHOP_NAME,
      banners,
      collections: collections.filter((section) => section.products.length > 0),
      categories: (await catalogRepository.findCategories()).map(
        presentCategory,
      ),
      subscribe: {
        ...content.subscribe,
        ready: billingReady(),
        shipping: {
          fee: settings.shippingFee,
          freeFrom: settings.freeShippingThreshold,
        },
      },
      ps: content.ps,
    };
  });
}
export const find = createAction(_find);
