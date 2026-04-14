import { NextRequest, NextResponse } from "next/server";
import { updateGuest } from "@/lib/db";

interface Ctx { params: { eventId: string } }

export async function POST(req: NextRequest, { params }: Ctx) {
  try {
    const { guestId, cardUrl } = await req.json();
    if (!guestId || !cardUrl) {
      return NextResponse.json({ error: "guestId and cardUrl required" }, { status: 400 });
    }
    await updateGuest(params.eventId, guestId, { cardUrl });
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
