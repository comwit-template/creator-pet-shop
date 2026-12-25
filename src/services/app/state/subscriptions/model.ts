import { model, query } from "@comwit/state";
import { subscriptions as api } from "../source";
import type { SubscriptionView } from "@/lib/commerce";
import type { SubscriptionsState } from "./types";
export const subscriptions = model<SubscriptionsState>({
  mine: query<SubscriptionView[], string>({
    initialData: [],
    queryFn: () => api.mine(),
  }),
  isSaving: false,
  error: null,
});
