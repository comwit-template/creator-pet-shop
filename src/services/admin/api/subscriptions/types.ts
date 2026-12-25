import type * as Types from "@/lib/commerce";
import type { PageRequest, Pageable } from "@/server/repository/types";
export type * from "@/lib/commerce";
export interface AdminSubscriptionsAPI {
  findAll(
    filter: Types.ListFilter,
    pageable: PageRequest,
  ): Promise<Pageable<Types.SubscriptionRow>>;
  /** 관리자가 끝낸다. 이미 결제한 주문은 그대로 둔다. */
  end(id: string, reason: string): Promise<void>;
}
