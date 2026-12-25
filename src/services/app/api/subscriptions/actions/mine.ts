"use server";
import { createAction } from "@/lib/utils";
import type * as Types from "../types";
import { commerceAction, presentSubscription } from "@/server/commerce";
import { subscriptionRepository } from "@/server/repository";
import { getAppServerSession } from "@/server/auth/app";
async function _mine(): Promise<Types.SubscriptionView[]> {
  return commerceAction(async () => {
    const session = await getAppServerSession();
    if (!session?.user) return [];
    const rows = await subscriptionRepository.findMine(session.user.id);
    return rows.map(presentSubscription);
  });
}
export const mine = createAction(_mine);
