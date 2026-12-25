"use server";
import { createAction } from "@/lib/utils";
import { entityId } from "@/lib/commerce";
import { commerceAction } from "@/server/commerce";
import { subscriptionRepository } from "@/server/repository";
import { requireCustomer } from "@/server/auth";
async function _cancel(id: string): Promise<void> {
  return commerceAction(async () => {
    const actor = await requireCustomer();
    await subscriptionRepository.cancel(entityId.parse(id), actor.id);
  });
}
export const cancel = createAction(_cancel);
