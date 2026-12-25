import { action } from "@comwit/state";
import { subscriptions as api } from "../../source";
import { mutate } from "@/lib/commerce-state";
import type { Address, SubscriptionInput } from "@/lib/commerce";
import { subscriptions } from "../model";
import type { SubscriptionsActions } from "../types";
export const manageActions = action<SubscriptionsActions>(({ state }) => {
  class ManageActions {
    private model = state(subscriptions);
    async start(input: SubscriptionInput, address: Address | null) {
      let started = false;
      await mutate(this.model, async () => {
        const data = await api.start(input, address);
        if (!data) {
          await this.model.mine.refetch();
          started = true;
          return;
        }
        const { loadTossPayments } =
          await import("@tosspayments/tosspayments-sdk");
        const toss = await loadTossPayments(data.clientKey);
        // 카드 등록 창으로 넘어간다. 등록을 마치면 서버가 첫 회차를 결제한다.
        await toss
          .payment({ customerKey: data.customerKey })
          .requestBillingAuth({
            method: "CARD",
            successUrl: data.successUrl,
            failUrl: data.failUrl,
            customerEmail: data.customerEmail,
          });
      });
      return started;
    }
    skip(id: string) {
      return this.change(() => api.skip(id));
    }
    unskip(id: string) {
      return this.change(() => api.unskip(id));
    }
    cancel(id: string) {
      return this.change(() => api.cancel(id));
    }
    private change(work: () => Promise<void>) {
      return mutate(this.model, async () => {
        await work();
        await this.model.mine.refetch();
      });
    }
  }
  return new ManageActions();
});
