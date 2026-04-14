/**
 * POST /api/seed
 * Creates a demo event with 8 guests for testing.
 * Safe to call multiple times — creates a new event each time.
 */
import { NextResponse } from "next/server";
import { createEvent, createGuest, updateGuest, saveCardTemplate, saveMessageTemplate } from "@/lib/db";
import { buildQRPayload } from "@/lib/qrcode";
import type { CardTypeEnum } from "@/types";

const DEMO_GUESTS: { name: string; phone: string; cardType: CardTypeEnum; maxEntry?: number }[] = [
  { name: "Alice Mensah",    phone: "+27820000001", cardType: "SINGLE" },
  { name: "Brian Osei",      phone: "+27820000002", cardType: "DOUBLE" },
  { name: "Cynthia Darko",   phone: "+27820000003", cardType: "SINGLE" },
  { name: "David Asante",    phone: "+27820000004", cardType: "DOUBLE" },
  { name: "Efua Boateng",    phone: "+27820000005", cardType: "SINGLE" },
  { name: "Felix Antwi",     phone: "+27820000006", cardType: "SPECIAL", maxEntry: 4 },
  { name: "Grace Owusu",     phone: "+27820000007", cardType: "SINGLE" },
  { name: "Henry Kusi",      phone: "+27820000008", cardType: "DOUBLE" },
];

export async function POST() {
  try {
    // 1. Create event (2 weeks from today)
    const eventDate = new Date();
    eventDate.setDate(eventDate.getDate() + 14);

    const event = await createEvent({
      name:      "The Grand Celebration 2026",
      date:      eventDate.toISOString(),
      organizer: "Demo Organizer",
    });

    // 2. Create guests
    for (const g of DEMO_GUESTS) {
      const maxEntryMap: Record<CardTypeEnum, number> = { SINGLE: 1, DOUBLE: 2, SPECIAL: g.maxEntry ?? 1 };
      const guest = await createGuest(event.id, {
        name:         g.name,
        phone:        g.phone,
        externalId:   undefined,
        cardType:     g.cardType,
        maxEntry:     maxEntryMap[g.cardType],
        currentEntry: 0,
        status:       "UNUSED",
        qrPayload:    "",
      });
      await updateGuest(event.id, guest.id, {
        qrPayload: buildQRPayload(event.id, guest.id),
      });
    }

    // 3. Create a default card template (portrait 560×800)
    await saveCardTemplate(event.id, {
      label:         "Default Invitation",
      cardType:      "SINGLE",
      maxEntry:      1,
      backgroundUrl: "",
      elements: [
        { id: "name",     type: "name",     x: 40,  y: 350, width: 480, height: 70,  fontSize: 42, fontFamily: "'Dancing Script', cursive", color: "#1e293b", bold: true, textAlign: "center" },
        { id: "cardtype", type: "cardtype", x: 20,  y: 20,  width: 100, height: 32,  fontSize: 13, color: "#4f46e5" },
        { id: "qr",       type: "qr",       x: 190, y: 580, width: 180, height: 180 },
      ],
    });

    // 4. Create sample message templates
    await saveMessageTemplate({
      name: "Wedding Invitation SMS",
      body: "Hello {{Name}}, you are warmly invited to {{EventName}} on {{Date}}. We look forward to celebrating with you!",
    });
    await saveMessageTemplate({
      name: "WhatsApp Invitation",
      body: "Dear {{Name}},\n\nYou are cordially invited to *{{EventName}}* 🎉\n\n📅 Date: {{Date}}\n\nPlease find your personalised invitation card attached. Present the QR code at the entrance.\n\nSee you there!",
    });

    return NextResponse.json({
      ok:        true,
      eventId:   event.id,
      eventName: event.name,
      guests:    DEMO_GUESTS.length,
    });
  } catch (err: unknown) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
