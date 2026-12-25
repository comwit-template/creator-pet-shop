import { model, query, keepPreviousData } from "@comwit/state";
import { adminSubscriptions as api } from "@/services/admin/api/subscriptions";
import { emptyPage, type SubscriptionRow } from "@/lib/commerce";
import type { Pageable } from "@/server/repository/types";
import type { DomainState, ListArgs } from "./types";
export const domain = model<DomainState>({
  list: query<Pageable<SubscriptionRow>, ListArgs>({
    initialData: emptyPage<SubscriptionRow>(),
    queryFn: (arg) => api.findAll(arg.filter, arg.pageable),
    placeholderData: keepPreviousData,
  }),
  filter: { search: "", status: "" },
  page: 1,
  isSaving: false,
  error: null,
});
