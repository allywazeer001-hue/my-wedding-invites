import { NextRequest, NextResponse } from "next/server";
import { getGuests, createGuest, updateGuest } from "@/lib/db";
import { buildQRPayload } from "@/lib/qrcode";
import type { CardTypeEnum } from "@/types";

interface Ctx { params: { eventId: string } }

export async function GET(_: NextRequest, { params }: Ctx) {
  try {
    const guests = await getGuests(params.eventId);
    return NextResponse.json(guests);
  } catch (err: unknown) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: Ctx) {
  try {
    const body = await req.json();
    const { name, phone, externalId, cardType = "SINGLE" } = body;
    if (!name || !phone) {
      return NextResponse.json({ error: "name and phone are required" }, { status: 400 });
    }

    const maxEntryMap: Record<CardTypeEnum, number> = { SINGLE: 1, DOUBLE: 2, SPECIAL: body.maxEntry ?? 1 };
    const maxEntry = maxEntryMap[cardType as CardTypeEnum] ?? 1;

    const guest = await createGuest(params.eventId, {
      name, phone,
      externalId:   externalId ?? undefined,
      cardType,
      maxEntry,
      currentEntry: 0,
      status:       "UNUSED",
      qrPayload:    "",
    });

    const qrPayload = buildQRPayload(params.eventId, guest.id);
    await updateGuest(params.eventId, guest.id, { qrPayload });

    return NextResponse.json({ ...guest, qrPayload }, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
