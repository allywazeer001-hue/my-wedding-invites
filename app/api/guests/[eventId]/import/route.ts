/**
 * POST /api/guests/[eventId]/import
 * Body: { sheetUrl: string, cardType?: CardTypeEnum, maxEntry?: number, dryRun?: boolean }
 *
 * Fetches rows from Google Sheets, deduplicates against existing guests,
 * and bulk-creates new guests in Firestore.
 */
import { NextRequest, NextResponse } from "next/server";
import { fetchGuestsFromSheet } from "@/lib/googleSheets";
import { getGuests, createGuest, updateGuest } from "@/lib/db";
import { buildQRPayload } from "@/lib/qrcode";
import type { CardTypeEnum, ImportResult } from "@/types";

interface Ctx { params: { eventId: string } }

export async function POST(req: NextRequest, { params }: Ctx) {
  try {
    const body = await req.json();
    const {
      sheetUrl,
      cardType   = "SINGLE" as CardTypeEnum,
      maxEntry,
      dryRun     = false,
      headerRow  = 1,
    } = body;

    if (!sheetUrl) {
      return NextResponse.json({ error: "sheetUrl is required" }, { status: 400 });
    }

    // Fetch rows from Sheets
    const rows = await fetchGuestsFromSheet(sheetUrl, headerRow);

    // Load existing guests to deduplicate by phone
    const existing = await getGuests(params.eventId);
    const existingPhones = new Set(existing.map((g) => g.phone.replace(/\s+/g, "")));

    const maxEntryMap: Record<CardTypeEnum, number> = { SINGLE: 1, DOUBLE: 2, SPECIAL: maxEntry ?? 1 };
    const resolvedMax = maxEntryMap[cardType as CardTypeEnum] ?? 1;

    const toImport = rows.filter((r) => !existingPhones.has(r.phone.replace(/\s+/g, "")));
    const skipped  = rows.length - toImport.length;

    if (dryRun) {
      return NextResponse.json({
        preview:  toImport.slice(0, 5),
        imported: toImport.length,
        skipped,
        errors:   [],
      });
    }

    const errors: string[] = [];
    let imported = 0;

    for (const row of toImport) {
      try {
        const guest = await createGuest(params.eventId, {
          name:         row.name,
          phone:        row.phone,
          externalId:   row.externalId ?? undefined,
          cardType,
          maxEntry:     resolvedMax,
          currentEntry: 0,
          status:       "UNUSED",
          qrPayload:    "",
        });
        const qrPayload = buildQRPayload(params.eventId, guest.id);
        await updateGuest(params.eventId, guest.id, { qrPayload });
        imported++;
      } catch (e: unknown) {
        errors.push(`${row.name}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }

    const result: ImportResult = { imported, skipped, errors };
    return NextResponse.json(result);
  } catch (err: unknown) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
