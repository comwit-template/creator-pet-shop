import type * as Types from "@/lib/commerce";
export type * from "@/lib/commerce";
export interface SubscriptionsAPI {
  /** 내가 받고 있는 정기배송. 로그인하지 않았으면 빈 목록. */
  mine(): Promise<Types.SubscriptionView[]>;
  /** 신청을 적고 카드 등록 창을 여는 값을 준다. 결제는 카드를 등록하고 돌아온 뒤 서버가 한다. */
  start(
    input: Types.SubscriptionInput,
    address: Types.Address | null,
  ): Promise<Types.SubscriptionStart>;
  /** 다음 것을 한 번 건너뛴다. */
  skip(id: string): Promise<void>;
  /** 건너뛴 것을 되돌린다. */
  unskip(id: string): Promise<void>;
  cancel(id: string): Promise<void>;
}
