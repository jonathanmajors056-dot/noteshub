import { NextResponse } from "next/server";
import { validateDraft } from "@/lib/student-tools";

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length")) > 12000) return NextResponse.json({ ok: false, error: "This draft is too large." }, { status: 413 });
  try {
    const raw = await request.text();
    if (raw.length > 12000) return NextResponse.json({ ok: false, error: "This draft is too large." }, { status: 413 });
    const result = validateDraft(JSON.parse(raw));
    if (result.error) return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
    // Validation is real; review and server storage are not provisioned. The UI
    // stores this draft locally and states that it has not been submitted.
    return NextResponse.json({ ok: true, mode: "local-draft", draft: result.draft });
  } catch { return NextResponse.json({ ok: false, error: "Send valid JSON with the three draft fields." }, { status: 400 }); }
}
