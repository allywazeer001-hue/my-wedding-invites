/**
 * Google Sheets integration — server-side only.
 * Uses a service account for read-only access.
 */
import { google } from "googleapis";

export interface SheetRow {
  name: string;
  phone: string;
  externalId?: string;
}

/** Extract spreadsheet ID from a Google Sheets URL or return the ID as-is */
function extractSheetId(input: string): string {
  const match = input.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : input.trim();
}

/** Build an authenticated Sheets client from env service account credentials */
function getSheetsClient() {
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: (process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"),
    },
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  });
  return google.sheets({ version: "v4", auth });
}

/**
 * Fetch all guest rows from a Google Sheet.
 *
 * Expected columns (case-insensitive):
 *  - Name (required)
 *  - Phone / Phone Number (required)
 *  - ID / External ID (optional)
 *
 * @param sheetUrlOrId  Full Sheets URL or spreadsheet ID
 * @param headerRow     1-based row number containing the headers (default: 1)
 */
export async function fetchGuestsFromSheet(
  sheetUrlOrId: string,
  headerRow = 1
): Promise<SheetRow[]> {
  const sheets = getSheetsClient();
  const spreadsheetId = extractSheetId(sheetUrlOrId);

  // Read first 1000 rows from the first sheet
  const range = `A${headerRow}:Z1000`;
  const res = await sheets.spreadsheets.values.get({ spreadsheetId, range });

  const rows = res.data.values;
  if (!rows || rows.length < 2) return [];

  // Map header names to column indices
  const headers = (rows[0] as string[]).map((h) => h.trim().toLowerCase());
  const idx = {
    name:  headers.findIndex((h) => h === "name"),
    phone: headers.findIndex((h) => h === "phone" || h === "phone number" || h === "phonenumber"),
    id:    headers.findIndex((h) => h === "id" || h === "external id" || h === "externalid"),
  };

  if (idx.name === -1) throw new Error("Sheet must contain a 'Name' column");
  if (idx.phone === -1) throw new Error("Sheet must contain a 'Phone' or 'Phone Number' column");

  const results: SheetRow[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i] as string[];
    const name  = row[idx.name]?.trim();
    const phone = row[idx.phone]?.trim();
    if (!name || !phone) continue; // skip empty rows
    results.push({
      name,
      phone,
      externalId: idx.id >= 0 ? row[idx.id]?.trim() : undefined,
    });
  }
  return results;
}

/**
 * Get the sheet metadata (title, tabs, etc.) for validation purposes.
 */
export async function getSheetMeta(sheetUrlOrId: string) {
  const sheets = getSheetsClient();
  const spreadsheetId = extractSheetId(sheetUrlOrId);
  const res = await sheets.spreadsheets.get({ spreadsheetId });
  return {
    title:  res.data.properties?.title,
    sheets: res.data.sheets?.map((s) => s.properties?.title),
  };
}
