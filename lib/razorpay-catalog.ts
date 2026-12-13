export const TEST_PRODUCT = {
  id: "test_checkout",
  amount: 100,
  currency: "INR",
  description: "NotesHub Test Mode checkout",
} as const;

type UnknownRecord = Record<string, unknown>;

export function parseTestOrderInput(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false as const, error: "Invalid order request" };
  }

  const body = value as UnknownRecord;
  if (body.productId !== TEST_PRODUCT.id) {
    return { ok: false as const, error: "Unsupported product" };
  }

  for (const clientControlledField of ["amount", "currency", "receipt", "notes"]) {
    if (clientControlledField in body) {
      return { ok: false as const, error: "Price, currency, receipt, and notes are server controlled" };
    }
  }

  return { ok: true as const, product: TEST_PRODUCT };
}
