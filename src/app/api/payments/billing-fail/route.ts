/* oxlint-disable custom/api-only-server-action -- External Toss callbacks require public HTTP route handlers. */
import { billingFailure } from "@/server/commerce";
export const GET = billingFailure;
