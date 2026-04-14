/**
 * SMS sending — supports Africa's Talking and Twilio.
 * Configured via SMS_PROVIDER env var ("africastalking" | "twilio").
 */

export interface SmsResult {
  phone: string;
  success: boolean;
  error?: string;
}

// ── Africa's Talking ─────────────────────────────────────────────────────────

async function sendViaAfricasTalking(phone: string, message: string): Promise<SmsResult> {
  try {
    // Dynamic import to avoid issues when AT SDK is not configured
    const AT = require("africastalking");
    const client = AT({
      apiKey:   process.env.AT_API_KEY!,
      username: process.env.AT_USERNAME!,
    });
    const sms = client.SMS;
    await sms.send({
      to:      [phone],
      message,
      from:    process.env.AT_SENDER_ID || undefined,
    });
    return { phone, success: true };
  } catch (err: unknown) {
    return { phone, success: false, error: err instanceof Error ? err.message : String(err) };
  }
}

// ── Twilio ───────────────────────────────────────────────────────────────────

async function sendViaTwilio(phone: string, message: string): Promise<SmsResult> {
  try {
    const twilio = require("twilio");
    const client = twilio(process.env.TWILIO_ACCOUNT_SID!, process.env.TWILIO_AUTH_TOKEN!);
    await client.messages.create({
      body: message,
      from: process.env.TWILIO_FROM_NUMBER!,
      to:   phone,
    });
    return { phone, success: true };
  } catch (err: unknown) {
    return { phone, success: false, error: err instanceof Error ? err.message : String(err) };
  }
}

// ── Public API ───────────────────────────────────────────────────────────────

export async function sendSMS(phone: string, message: string): Promise<SmsResult> {
  const provider = (process.env.SMS_PROVIDER ?? "africastalking").toLowerCase();
  if (provider === "twilio") return sendViaTwilio(phone, message);
  return sendViaAfricasTalking(phone, message);
}

/**
 * Send SMS to multiple recipients.
 * Processes sequentially to respect API rate limits.
 */
export async function sendBulkSMS(
  recipients: { phone: string; message: string }[]
): Promise<SmsResult[]> {
  const results: SmsResult[] = [];
  for (const { phone, message } of recipients) {
    results.push(await sendSMS(phone, message));
    // small delay to avoid rate-limit bursts
    await new Promise((r) => setTimeout(r, 100));
  }
  return results;
}

/** Replace {{Name}}, {{EventName}}, {{Date}} in a template body */
export function renderTemplate(
  body: string,
  vars: { Name?: string; EventName?: string; Date?: string }
): string {
  return body
    .replace(/\{\{Name\}\}/g, vars.Name ?? "")
    .replace(/\{\{EventName\}\}/g, vars.EventName ?? "")
    .replace(/\{\{Date\}\}/g, vars.Date ?? "");
}
