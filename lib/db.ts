/**
 * Type-safe data layer backed by Google Sheets.
 * Replaces lib/firestore.ts — drop-in compatible API.
 */
import { getAll, getById, insert, update, remove, SHEETS } from "./sheets";
import type {
  Event, Guest, CardTemplate, MessageTemplate,
  ScanLog, SendJobRecord, GuestStatus,
} from "@/types";

// ── Events ───────────────────────────────────────────────────────────────────

export async function getEvents(): Promise<Event[]> {
  const rows = await getAll<Event>(SHEETS.events);
  return rows.sort((a, b) => (a.createdAt > b.createdAt ? -1 : 1));
}

export async function getEvent(id: string): Promise<Event | null> {
  return getById<Event>(SHEETS.events, id);
}

export async function createEvent(data: Omit<Event, "id" | "createdAt" | "updatedAt">): Promise<Event> {
  return insert<Event>(SHEETS.events, data);
}

export async function updateEvent(id: string, data: Partial<Event>): Promise<void> {
  return update<Event>(SHEETS.events, id, data);
}

export async function deleteEvent(id: string): Promise<void> {
  return remove(SHEETS.events, id);
}

// ── Guests ───────────────────────────────────────────────────────────────────

function coerceGuest(raw: Record<string, unknown>): Guest {
  return {
    ...(raw as unknown as Guest),
    maxEntry:     Number(raw.maxEntry)     || 1,
    currentEntry: Number(raw.currentEntry) || 0,
  };
}

export async function getGuests(eventId: string): Promise<Guest[]> {
  const rows = await getAll<Record<string, unknown>>(SHEETS.guests);
  return rows
    .filter(r => r.eventId === eventId)
    .map(coerceGuest)
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
}

export async function getGuest(eventId: string, guestId: string): Promise<Guest | null> {
  const row = await getById<Record<string, unknown>>(SHEETS.guests, guestId);
  if (!row || row.eventId !== eventId) return null;
  return coerceGuest(row);
}

export async function createGuest(
  eventId: string,
  data: Omit<Guest, "id" | "eventId" | "createdAt" | "updatedAt">
): Promise<Guest> {
  return (await insert<Guest>(SHEETS.guests, { ...data, eventId }));
}

export async function updateGuest(
  _eventId: string,
  guestId: string,
  data: Partial<Guest>
): Promise<void> {
  return update<Guest>(SHEETS.guests, guestId, data);
}

export async function deleteGuest(_eventId: string, guestId: string): Promise<void> {
  return remove(SHEETS.guests, guestId);
}

/**
 * Process a QR scan. Not atomic (Sheets has no transactions),
 * but safe enough for MVP gate-checking.
 */
export async function processScan(
  eventId: string,
  guestId: string,
  action: "SCAN_ONE" | "SCAN_ALL" | null,
  customCount?: number
): Promise<{ guest: Guest; requiresChoice: boolean; newStatus?: GuestStatus }> {
  const guest = await getGuest(eventId, guestId);
  if (!guest) throw new Error("Guest not found");

  if (guest.currentEntry >= guest.maxEntry) {
    return { guest, requiresChoice: false, newStatus: "FULLY_USED" };
  }

  const remaining = guest.maxEntry - guest.currentEntry;

  // Single entry → mark fully used immediately, no choice needed
  if (guest.maxEntry === 1) {
    const newEntry = guest.maxEntry;
    await updateGuest(eventId, guestId, { currentEntry: newEntry, status: "FULLY_USED" });
    await insert<ScanLog>(SHEETS.scanLogs, {
      eventId, guestId, guestName: guest.name, action: "SCAN_ONE",
      entriesBefore: guest.currentEntry, entriesAfter: newEntry, scannedAt: new Date().toISOString(),
    } as Omit<ScanLog, "id" | "createdAt" | "updatedAt">);
    return { guest: { ...guest, currentEntry: newEntry, status: "FULLY_USED" }, requiresChoice: false, newStatus: "FULLY_USED" };
  }

  // Multi-entry, no action yet → ask user which option
  if (action === null) {
    return { guest, requiresChoice: true };
  }

  // SCAN_ALL → use all remaining
  if (action === "SCAN_ALL") {
    const newEntry = guest.maxEntry;
    await updateGuest(eventId, guestId, { currentEntry: newEntry, status: "FULLY_USED" });
    await insert<ScanLog>(SHEETS.scanLogs, {
      eventId, guestId, guestName: guest.name, action: "SCAN_ALL",
      entriesBefore: guest.currentEntry, entriesAfter: newEntry, scannedAt: new Date().toISOString(),
    } as Omit<ScanLog, "id" | "createdAt" | "updatedAt">);
    return { guest: { ...guest, currentEntry: newEntry, status: "FULLY_USED" }, requiresChoice: false, newStatus: "FULLY_USED" };
  }

  // SCAN_ONE with optional customCount (for SPECIAL cards)
  const delta    = customCount ? Math.min(Math.max(1, customCount), remaining) : 1;
  const newEntry = guest.currentEntry + delta;
  const newStatus: GuestStatus = newEntry >= guest.maxEntry ? "FULLY_USED" : "PARTIALLY_USED";
  await updateGuest(eventId, guestId, { currentEntry: newEntry, status: newStatus });
  await insert<ScanLog>(SHEETS.scanLogs, {
    eventId, guestId, guestName: guest.name, action: "SCAN_ONE",
    entriesBefore: guest.currentEntry, entriesAfter: newEntry, scannedAt: new Date().toISOString(),
  } as Omit<ScanLog, "id" | "createdAt" | "updatedAt">);
  return { guest: { ...guest, currentEntry: newEntry, status: newStatus }, requiresChoice: false, newStatus };
}

// ── Card Templates ───────────────────────────────────────────────────────────

export async function getCardTemplates(eventId: string): Promise<CardTemplate[]> {
  const rows = await getAll<Record<string, unknown>>(SHEETS.cardTemplates);
  return rows
    .filter(r => r.eventId === eventId)
    .map(r => ({
      ...r,
      maxEntry: Number(r.maxEntry) || 1,
      elements: typeof r.elements === "string"
        ? JSON.parse(r.elements || "[]")
        : (r.elements ?? []),
    })) as CardTemplate[];
}

export async function saveCardTemplate(
  eventId: string,
  data: Omit<CardTemplate, "id" | "eventId" | "createdAt" | "updatedAt">,
  id?: string
): Promise<CardTemplate> {
  const payload = {
    ...data,
    elements: JSON.stringify(data.elements ?? []),
    eventId,
  };
  if (id) {
    await update(SHEETS.cardTemplates, id, payload as Record<string, unknown>);
    const saved = await getById<Record<string, unknown>>(SHEETS.cardTemplates, id);
    return {
      ...(saved ?? {}),
      ...data,
      id,
      eventId,
      elements: data.elements ?? [],
    } as CardTemplate;
  }
  const inserted = await insert<CardTemplate>(SHEETS.cardTemplates, payload as Record<string, unknown>);
  return { ...inserted, elements: data.elements ?? [] };
}

export async function deleteCardTemplate(_eventId: string, templateId: string): Promise<void> {
  return remove(SHEETS.cardTemplates, templateId);
}

// ── Message Templates ────────────────────────────────────────────────────────

export async function getMessageTemplates(): Promise<MessageTemplate[]> {
  return getAll<MessageTemplate>(SHEETS.messageTemplates);
}

export async function saveMessageTemplate(
  data: Omit<MessageTemplate, "id" | "createdAt" | "updatedAt">,
  id?: string
): Promise<MessageTemplate> {
  if (id) {
    await update<MessageTemplate>(SHEETS.messageTemplates, id, data);
    return { ...data, id, createdAt: "", updatedAt: new Date().toISOString() };
  }
  return insert<MessageTemplate>(SHEETS.messageTemplates, data);
}

export async function deleteMessageTemplate(id: string): Promise<void> {
  return remove(SHEETS.messageTemplates, id);
}

// ── Send Jobs ────────────────────────────────────────────────────────────────

export async function createSendJob(data: Omit<SendJobRecord, "id">): Promise<SendJobRecord> {
  return insert<SendJobRecord>(SHEETS.sendJobs, {
    ...data,
    errors: JSON.stringify(data.errors ?? []),
  } as Record<string, unknown>);
}

export async function updateSendJob(id: string, data: Partial<SendJobRecord>): Promise<void> {
  const patch: Partial<SendJobRecord> = { ...data };
  if (Array.isArray(data.errors)) {
    (patch as Record<string, unknown>).errors = JSON.stringify(data.errors);
  }
  return update<SendJobRecord>(SHEETS.sendJobs, id, patch);
}

export async function getSendJobs(): Promise<SendJobRecord[]> {
  const rows = await getAll<Record<string, unknown>>(SHEETS.sendJobs);
  return rows.map(r => ({
    ...r,
    totalGuests: Number(r.totalGuests) || 0,
    sent:        Number(r.sent)        || 0,
    failed:      Number(r.failed)      || 0,
    errors:      typeof r.errors === "string"
      ? JSON.parse(r.errors || "[]")
      : (r.errors ?? []),
  })) as SendJobRecord[];
}

// ── Compatibility stubs for components using Firestore listeners ─────────────
// These are replaced by polling hooks on the client side.
// Kept here so import paths don't break during migration.

export function subscribeToGuests(
  _eventId: string,
  _callback: (guests: Guest[]) => void
): () => void {
  // No-op: use usePolling hook instead
  return () => {};
}

export function subscribeToSendJobs(
  _callback: (jobs: SendJobRecord[]) => void
): () => void {
  return () => {};
}
