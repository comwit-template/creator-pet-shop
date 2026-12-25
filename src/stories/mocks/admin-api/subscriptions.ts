import type { AdminSubscriptionsAPI } from "@/services/admin/api/subscriptions";
import { findItem, list, mockApi } from "../runtime";
export const adminSubscriptions = {
  findAll: mockApi<AdminSubscriptionsAPI["findAll"]>((db, filter, page) =>
    list(db.subscriptions, filter, page),
  ),
  end: mockApi<AdminSubscriptionsAPI["end"]>((db, id, reason) => {
    Object.assign(findItem(db.subscriptions, id), {
      status: "ended",
      statusLabel: "끝남",
      endReason: reason,
    });
  }),
} satisfies AdminSubscriptionsAPI;
