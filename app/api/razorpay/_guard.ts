import { NextResponse } from "next/server";

/**
 * The paid NotesHub boundary is implemented by the authenticated Cloudflare
 * Pages Functions bundle. These Next.js routes remain in the source tree for
 * historical compatibility, but must never become an accidental unauthenticated
 * payment surface if this workspace is deployed to Vercel.
 */
export function paymentRuntimeUnavailable() {
  return NextResponse.json(
    { error: "Payment API is served by the configured Cloudflare Pages Functions runtime" },
    { status: 410, headers: { "cache-control": "no-store" } },
  );
}
