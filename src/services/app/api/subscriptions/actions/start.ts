"use server";
import { createAction } from "@/lib/utils";
import type * as Types from "../types";
import * as input from "@/lib/commerce";
import { emptyStorefront, storefrontSchema } from "@/lib/storefront";
import { commerceAction } from "@/server/commerce";
import {
  storefrontRepository,
  subscriptionRepository,
} from "@/server/repository";
import { getPaymentConfiguration } from "@/server/payments";
import { requireCustomer } from "@/server/auth";
async function _start(
  request: Types.SubscriptionInput,
  address: Types.Address | null,
): Promise<Types.SubscriptionStart> {
  return commerceAction(async () => {
    const actor = await requireCustomer();
    const settings = getPaymentConfiguration("billing");
    const raw = await storefrontRepository.find();
    const home = raw
      ? storefrontSchema.parse(JSON.parse(raw))
      : emptyStorefront();
    const id = await subscriptionRepository.prepare(
      input.subscriptionInput.parse(request),
      input.addressSchema.parse(address),
      home.subscribe,
      actor,
    );
    return {
      clientKey: settings.clientKey,
      customerKey: actor.id,
      customerEmail: actor.email,
      successUrl: `${settings.appUrl}/api/payments/billing?subscription=${id}`,
      failUrl: `${settings.appUrl}/api/payments/billing-fail`,
    };
  });
}
export const start = createAction(_start);
