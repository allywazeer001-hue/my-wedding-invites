/**
 * Google Sheets as a database.
 *
 * One spreadsheet (GOOGLE_SPREADSHEET_ID) acts as the DB.
 * Each collection is a separate sheet tab.
 * Row 1 = headers, Row 2+ = data.
 *
 * Required env vars:
 *   GOOGLE_SERVICE_ACCOUNT_EMAIL
 *   GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY
 *   GOOGLE_SPREADSHEET_ID
 */
import { google, sheets_v4 } from "googleapis";
import { v4 as uuid } from "uuid";

// ── Sheet / column definitions ───────────────────────────────────────────────

export const SHEETS = {
  events:           "events",
  guests:           "guests",
  cardTemplates:    "cardTemplates",
  messageTemplates: "messageTemplates",
  scanLogs:         "scanLogs",
  sendJobs:         "sendJobs",
} as const;

const HEADERS: Record<string, string[]> = {
  events:           ["id","name","date","organizer","createdAt","updatedAt"],
  guests:           ["id","eventId","name","phone","externalId","cardType","maxEntry","currentEntry","status","qrPayload","cardUrl","createdAt","updatedAt"],
  cardTemplates:    ["id","eventId","label","cardType","maxEntry","backgroundUrl","elements","createdAt","updatedAt"],
  messageTemplates: ["id","name","body","createdAt","updatedAt"],
  scanLogs:         ["id","eventId","guestId","guestName","action","entriesBefore","entriesAfter","scannedAt"],
  sendJobs:         ["id","eventId","templateId","channel","totalGuests","sent","failed","status","errors","startedAt","finishedAt"],
};

// ── Auth ─────────────────────────────────────────────────────────────────────

function getClient(): sheets_v4.Sheets {
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key:  (process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"),
    },
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  return google.sheets({ version: "v4", auth });
}

const SPREADSHEET_ID = () => {
  const id = process.env.GOOGLE_SPREADSHEET_ID;
  if (!id) throw new Error("GOOGLE_SPREADSHEET_ID is not set in .env.local");
  return id;
};

// ── Ensure sheet tab exists with headers ──────────────────────────────────────

const initialised = new Set<string>();

async function ensureSheet(client: sheets_v4.Sheets, sheetName: string) {
  if (initialised.has(sheetName)) return;

  const spreadsheet = await client.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID() });
  const exists = spreadsheet.data.sheets?.some(s => s.properties?.title === sheetName);

  if (!exists) {
    // Add sheet tab
    await client.spreadsheets.batchUpdate({
      spreadsheetId: SPREADSHEET_ID(),
      requestBody: {
        requests: [{ addSheet: { properties: { title: sheetName } } }],
      },
    });
    // Write headers
    await client.spreadsheets.values.update({
      spreadsheetId:     SPREADSHEET_ID(),
      range:             `${sheetName}!A1`,
      valueInputOption:  "RAW",
      requestBody:       { values: [HEADERS[sheetName]] },
    });
  } else {
    // Ensure headers row exists
    const headerRes = await client.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID(),
      range:         `${sheetName}!A1:Z1`,
    });
    if (!headerRes.data.values?.length) {
      await client.spreadsheets.values.update({
        spreadsheetId:    SPREADSHEET_ID(),
        range:            `${sheetName}!A1`,
        valueInputOption: "RAW",
        requestBody:      { values: [HEADERS[sheetName]] },
      });
    }
  }

  initialised.add(sheetName);
}

// ── Low-level row helpers ─────────────────────────────────────────────────────

/** Read all rows from a sheet, returned as plain objects. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function getAll<T = Record<string, any>>(sheetName: string): Promise<T[]> {
  const client = getClient();
  await ensureSheet(client, sheetName);

  const res = await client.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID(),
    range:         `${sheetName}!A1:Z`,
  });

  const rows = res.data.values ?? [];
  if (rows.length < 2) return [];

  const headers = rows[0] as string[];
  return rows.slice(1).map(row =>
    Object.fromEntries(headers.map((h, i) => [h, row[i] ?? ""])) as T
  );
}

/** Append a new row. Generates an id if not provided. Returns the inserted object. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function insert<T = Record<string, any>>(
  sheetName: string,
  data: Record<string, unknown>
): Promise<T> {
  const client = getClient();
  await ensureSheet(client, sheetName);

  const now = new Date().toISOString();
  const record: Record<string, unknown> = {
    id:        uuid(),
    createdAt: now,
    updatedAt: now,
    ...data,
  };

  const headers = HEADERS[sheetName];
  const row     = headers.map(h => {
    const v = record[h];
    return typeof v === "object" ? JSON.stringify(v) : (v ?? "");
  });

  await client.spreadsheets.values.append({
    spreadsheetId:    SPREADSHEET_ID(),
    range:            `${sheetName}!A1`,
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody:      { values: [row] },
  });

  return record as T;
}

/** Find a row by id and return its 1-based row number (or null). */
async function findRowIndex(
  client: sheets_v4.Sheets,
  sheetName: string,
  id: string
): Promise<number | null> {
  const res = await client.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID(),
    range:         `${sheetName}!A:A`,
  });
  const col = res.data.values ?? [];
  for (let i = 1; i < col.length; i++) {
    if (col[i]?.[0] === id) return i + 1; // 1-based, +1 because of header row
  }
  return null;
}

/** Update fields on a row identified by id. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function update<T = Record<string, any>>(
  sheetName: string,
  id: string,
  patch: Partial<T> | Record<string, unknown>
): Promise<void> {
  const client = getClient();
  await ensureSheet(client, sheetName);

  // Read the current row
  const rowIdx = await findRowIndex(client, sheetName, id);
  if (!rowIdx) throw new Error(`Row ${id} not found in ${sheetName}`);

  const res = await client.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID(),
    range:         `${sheetName}!A${rowIdx}:Z${rowIdx}`,
  });
  const headers    = HEADERS[sheetName];
  const currentRow = res.data.values?.[0] ?? [];
  const current    = Object.fromEntries(headers.map((h, i) => [h, currentRow[i] ?? ""]));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const merged: Record<string, any> = { ...current, ...(patch as Record<string, unknown>), updatedAt: new Date().toISOString() };
  const newRow  = headers.map(h => {
    const v = merged[h];
    return typeof v === "object" ? JSON.stringify(v) : (v ?? "");
  });

  await client.spreadsheets.values.update({
    spreadsheetId:    SPREADSHEET_ID(),
    range:            `${sheetName}!A${rowIdx}:Z${rowIdx}`,
    valueInputOption: "RAW",
    requestBody:      { values: [newRow] },
  });
}

/** Delete a row by id. */
export async function remove(sheetName: string, id: string): Promise<void> {
  const client = getClient();
  await ensureSheet(client, sheetName);

  const rowIdx = await findRowIndex(client, sheetName, id);
  if (!rowIdx) return; // already gone

  // Get the sheet id
  const spreadsheet = await client.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID() });
  const sheet       = spreadsheet.data.sheets?.find(s => s.properties?.title === sheetName);
  const sheetId     = sheet?.properties?.sheetId ?? 0;

  await client.spreadsheets.batchUpdate({
    spreadsheetId: SPREADSHEET_ID(),
    requestBody: {
      requests: [{
        deleteDimension: {
          range: { sheetId, dimension: "ROWS", startIndex: rowIdx - 1, endIndex: rowIdx },
        },
      }],
    },
  });
}

/** Get a single row by id. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function getById<T = Record<string, any>>(
  sheetName: string,
  id: string
): Promise<T | null> {
  const rows = await getAll<T>(sheetName);
  return rows.find(r => (r as { id: string }).id === id) ?? null;
}
