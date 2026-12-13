import { paymentRuntimeUnavailable } from "../_guard";

export const runtime = "nodejs";

export async function POST() {
  return paymentRuntimeUnavailable();
}
