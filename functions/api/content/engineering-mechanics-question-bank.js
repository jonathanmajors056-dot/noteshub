import { json, requireAuth } from "../auth/_shared.js";
import { getPaymentProduct } from "../razorpay/_shared.js";

const ASSET_KEY = "DBATU_Engineering_Mechanics_Question_Bank_60.pdf";

export async function onRequestGet(context) {
  const auth = await requireAuth(context);
  if (auth.response) return auth.response;
  const product = getPaymentProduct(context.env);
  if (!product) return json({ error: "Payment catalog is not configured" }, 503);
  if (!context.env.PAYMENT_DB) return json({ error: "Protected content is not configured" }, 503);
  const entitlement = await context.env.PAYMENT_DB.prepare("SELECT entitlement_id FROM entitlements WHERE subject_id = ?1 AND product_id = ?2 AND status = 'active' LIMIT 1").bind(auth.user.userId, product.id).first();
  if (!entitlement) return json({ error: "Purchase required" }, 403);

  if (context.env.PROTECTED_ASSETS) {
    const object = await context.env.PROTECTED_ASSETS.get(ASSET_KEY);
    if (!object) return json({ error: "Protected content is unavailable" }, 404);
    return new Response(object.body, {
      headers: {
        "content-type": object.httpMetadata?.contentType || "application/pdf",
        "content-disposition": `attachment; filename="${ASSET_KEY}"`,
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
      },
    });
  }

  if (!context.env.PAYMENT_DB) return json({ error: "Protected content is not configured" }, 503);
  const asset = await context.env.PAYMENT_DB.prepare("SELECT content_type FROM protected_assets WHERE asset_key = ?1").bind(ASSET_KEY).first();
  if (!asset) return json({ error: "Protected content is unavailable" }, 404);
  const chunks = await context.env.PAYMENT_DB.prepare("SELECT content FROM protected_asset_chunks WHERE asset_key = ?1 ORDER BY chunk_index").bind(ASSET_KEY).all();
  const parts = chunks.results.map((row) => row.content instanceof ArrayBuffer ? new Uint8Array(row.content) : row.content instanceof Uint8Array ? row.content : Uint8Array.from(row.content || []));
  const bytes = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) { bytes.set(part, offset); offset += part.length; }
  return new Response(bytes, {
    headers: {
      "content-type": asset.content_type || "application/pdf",
      "content-disposition": `attachment; filename="${ASSET_KEY}"`,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
