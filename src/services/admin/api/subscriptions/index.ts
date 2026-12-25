import { resolveActions } from "@/lib/utils";
export * from "./types";
import { findAll } from "./actions/find-all";
import { end } from "./actions/end";
export const adminSubscriptions = resolveActions({ findAll, end });
