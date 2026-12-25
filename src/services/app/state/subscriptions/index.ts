"use client";
export * from "./types";
import { create } from "@comwit/state";
import { subscriptions } from "./model";
import { manageActions } from "./actions/manage";
import type { SubscriptionsActions, SubscriptionsState } from "./types";
export const useSubscriptions = create<
  SubscriptionsState,
  SubscriptionsActions
>(subscriptions, { actions: [manageActions] });
