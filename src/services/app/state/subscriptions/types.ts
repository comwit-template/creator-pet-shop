import type { Query } from "@comwit/state";
import type {
  Address,
  SubscriptionInput,
  SubscriptionView,
} from "@/lib/commerce";
export type * from "@/lib/commerce";
export type SubscriptionsState = {
  mine: Query<SubscriptionView[], string>;
  isSaving: boolean;
  error: string | null;
};
export type SubscriptionsActions = {
  /** 카드 등록 창을 연다. 견본이면 바로 시작하고 true. */
  start(input: SubscriptionInput, address: Address | null): Promise<boolean>;
  skip(id: string): Promise<void>;
  unskip(id: string): Promise<void>;
  cancel(id: string): Promise<void>;
};
