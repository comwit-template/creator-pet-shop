import { resolveActions } from "@/lib/utils";
export * from "./types";
import { mine } from "./actions/mine";
import { start } from "./actions/start";
import { skip } from "./actions/skip";
import { unskip } from "./actions/unskip";
import { cancel } from "./actions/cancel";
export const subscriptions = resolveActions({
  mine,
  start,
  skip,
  unskip,
  cancel,
});
