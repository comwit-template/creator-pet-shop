"use server";
import { z } from "zod";
import { createAction } from "@/lib/utils";
import { entityId } from "@/lib/commerce";
import { commerceAction } from "@/server/commerce";
import { subscriptionRepository } from "@/server/repository";
import { requireAdmin } from "@/server/auth";
async function _end(id: string, reason: string): Promise<void> {
  return commerceAction(async () => {
    const actor = await requireAdmin();
    await subscriptionRepository.end(
      entityId.parse(id),
      z.string().trim().min(2, "사유를 적어주세요.").max(120).parse(reason),
      actor.id,
    );
  });
}
export const end = createAction(_end);
