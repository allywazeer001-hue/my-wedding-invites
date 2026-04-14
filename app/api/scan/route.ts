import { NextRequest, NextResponse } from "next/server";
import { processScan } from "@/lib/db";
import { parseQRPayload } from "@/lib/qrcode";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { qrPayload, action = null, customCount } = body as {
      qrPayload?: string;
      action?: string | null;
      customCount?: number;
    };

    if (!qrPayload) {
      return NextResponse.json({ error: "qrPayload is required" }, { status: 400 });
    }

    const parsed = parseQRPayload(qrPayload);
    if (!parsed) {
      return NextResponse.json({ error: "Invalid QR code — not issued by this system" }, { status: 400 });
    }

    const { eventId, guestId } = parsed;
    const result = await processScan(
      eventId, guestId,
      action as "SCAN_ONE" | "SCAN_ALL" | null,
      customCount ? Number(customCount) : undefined
    );

    // Guest fully used and no new action taken
    if (!result.requiresChoice && result.guest.currentEntry >= result.guest.maxEntry && !result.newStatus) {
      return NextResponse.json(
        { error: "Entry limit reached — this invitation has already been fully used", guest: result.guest },
        { status: 409 }
      );
    }

    return NextResponse.json(result);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const status = msg === "Guest not found" ? 404 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
