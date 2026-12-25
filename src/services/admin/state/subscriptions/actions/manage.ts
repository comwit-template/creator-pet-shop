import { action } from "@comwit/state";
import { adminSubscriptions as api } from "@/services/admin/api/subscriptions";
import { mutate } from "@/lib/commerce-state";
import type { ListFilter } from "@/lib/commerce";
import type { DomainActions } from "../types";
import { domain } from "../model";
export const manageActions = action<DomainActions>(({ state }) => {
  class ManageActions {
    private model = state(domain);
    setFilter(filter: Partial<ListFilter>) {
      this.model.filter = { ...this.model.filter, ...filter };
      this.model.page = 1;
    }
    setPage(page: number) {
      this.model.page = page;
    }
    async refresh() {
      await this.model.list.refetch();
    }
    end(id: string, reason: string) {
      return mutate(
        this.model,
        async () => {
          await api.end(id, reason);
          await this.model.list.refetch();
        },
        "정기배송을 끝냈습니다.",
      );
    }
  }
  return new ManageActions();
});
