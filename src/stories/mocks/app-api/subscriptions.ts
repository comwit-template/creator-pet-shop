import type { SubscriptionsAPI } from "@/services/app/api/subscriptions";
import { addDays, schedule } from "@/lib/commerce";
import { findItem, mockApi } from "../runtime";
export const subscriptions = {
  mine: mockApi<SubscriptionsAPI["mine"]>((db) =>
    db.subscriptions.filter((row) => row.status !== "ended"),
  ),
  start: mockApi<SubscriptionsAPI["start"]>(() => {
    throw new Error("스토리북에서 카드 등록 요청을 확인했습니다.");
  }),
  skip: mockApi<SubscriptionsAPI["skip"]>((db, id) => {
    const row = findItem(db.subscriptions, id);
    Object.assign(
      row,
      schedule(addDays(row.nextOn, row.weeks * 7), row.weeks),
      { skipped: true },
    );
  }),
  unskip: mockApi<SubscriptionsAPI["unskip"]>((db, id) => {
    const row = findItem(db.subscriptions, id);
    Object.assign(
      row,
      schedule(addDays(row.nextOn, -row.weeks * 7), row.weeks),
      { skipped: false },
    );
  }),
  cancel: mockApi<SubscriptionsAPI["cancel"]>((db, id) => {
    findItem(db.subscriptions, id).status = "ended";
  }),
} satisfies SubscriptionsAPI;
