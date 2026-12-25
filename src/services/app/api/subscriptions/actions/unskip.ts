"use server";
import { createAction } from "@/lib/utils";
import { entityId } from "@/lib/commerce";
import { commerceAction } from "@/server/commerce";
import { subscriptionRepository } from "@/server/repository";
import { requireCustomer } from "@/server/auth";
async function _unskip(id: string): Promise<void> {
  return commerceAction(async () => {
    const actor = await requireCustomer();
    await subscriptionRepository.unskip(entityId.parse(id), actor.id);
  });
}
export const unskip = createAction(_unskip);
