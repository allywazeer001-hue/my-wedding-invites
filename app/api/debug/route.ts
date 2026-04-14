import { NextResponse } from "next/server";
import { google } from "googleapis";

export async function GET() {
  const results: Record<string, string> = {};

  // 1. Check env vars
  results.spreadsheetId    = process.env.GOOGLE_SPREADSHEET_ID     ? "✓ SET" : "✗ MISSING";
  results.serviceEmail     = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ? `✓ ${process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL}` : "✗ MISSING";
  results.privateKey       = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY ? "✓ SET (hidden)" : "✗ MISSING";

  // 2. Try to authenticate
  try {
    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
        private_key:  (process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"),
      },
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });
    await auth.getClient();
    results.auth = "✓ Auth token obtained successfully";
  } catch (e: unknown) {
    results.auth = `✗ Auth failed: ${e instanceof Error ? e.message : String(e)}`;
    return NextResponse.json(results);
  }

  // 3. Try to access the spreadsheet
  try {
    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
        private_key:  (process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"),
      },
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });
    const sheets = google.sheets({ version: "v4", auth });
    const res = await sheets.spreadsheets.get({
      spreadsheetId: process.env.GOOGLE_SPREADSHEET_ID!,
    });
    results.spreadsheet = `✓ Connected! Title: "${res.data.properties?.title}"`;
    results.verdict = "ALL GOOD — everything is configured correctly";
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    results.spreadsheet = `✗ Read failed: ${msg}`;
    return NextResponse.json(results);
  }

  // 4. Try a WRITE operation (batchUpdate — this is what getEvents needs)
  try {
    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
        private_key:  (process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"),
      },
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });
    const sheets = google.sheets({ version: "v4", auth });
    // Try reading a cell — safe write test via values.get
    await sheets.spreadsheets.values.get({
      spreadsheetId: process.env.GOOGLE_SPREADSHEET_ID!,
      range: "Sheet1!A1",
    });
    // Now try an actual write
    await sheets.spreadsheets.values.update({
      spreadsheetId: process.env.GOOGLE_SPREADSHEET_ID!,
      range: "Sheet1!A1",
      valueInputOption: "RAW",
      requestBody: { values: [["debug-test"]] },
    });
    results.writeAccess = "✓ Write access confirmed — Editor permission works";
    results.verdict = "ALL GOOD — app is ready to use";
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    results.writeAccess = `✗ WRITE FAILED: ${msg}`;
    results.verdict = "PROBLEM FOUND";
    results.fix = `You shared the spreadsheet publicly but the service account needs to be added BY EMAIL as Editor.\n\nSteps:\n1. Open: https://docs.google.com/spreadsheets/d/${process.env.GOOGLE_SPREADSHEET_ID}\n2. Click Share (top right blue button)\n3. In the 'Add people' box type: ${process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL}\n4. Set role to EDITOR\n5. Click Send — if it says 'no Google account' click 'Share anyway'\n6. Refresh the app`;
  }

  return NextResponse.json(results, { status: 200 });
}
