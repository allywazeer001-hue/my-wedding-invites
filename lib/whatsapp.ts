/**
 * WhatsApp Cloud API (Meta) integration.
 *
 * Env vars required:
 *   WHATSAPP_TOKEN     – permanent access token from Meta Business
 *   WHATSAPP_PHONE_ID  – Phone Number ID (not the display number)
 *   WHATSAPP_API_VERSION – e.g. "v19.0" (default)
 */

export interface WaResult {
  phone: string;
  success: boolean;
  messageId?: string;
  error?: string;
}

const BASE_URL = () =>
  `https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION ?? "v19.0"}/${process.env.WHATSAPP_PHONE_ID}/messages`;

const headers = () => ({
  "Content-Type": "application/json",
  Authorization:  `Bearer ${process.env.WHATSAPP_TOKEN}`,
});

/** Normalise phone: ensure it starts with country code, no spaces or + */
function normalisePhone(phone: string): string {
  return phone.replace(/\s+/g, "").replace(/^\+/, "");
}

// ── Text message ─────────────────────────────────────────────────────────────

export async function sendWhatsAppText(phone: string, message: string): Promise<WaResult> {
  const to = normalisePhone(phone);
  try {
    const res = await fetch(BASE_URL(), {
      method:  "POST",
      headers: headers(),
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type:    "individual",
        to,
        type: "text",
        text: { preview_url: false, body: message },
      }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error?.message ?? JSON.stringify(json));
    return { phone: to, success: true, messageId: json.messages?.[0]?.id };
  } catch (err: unknown) {
    return { phone: to, success: false, error: err instanceof Error ? err.message : String(err) };
  }
}

// ── Image / PDF attachment ────────────────────────────────────────────────────

/**
 * Send a WhatsApp message that includes a hosted image or PDF attachment.
 *
 * @param phone     Recipient phone number (with country code)
 * @param caption   Text message shown alongside the media
 * @param mediaUrl  Publicly accessible URL to the image / PDF
 * @param mimeType  "image/jpeg" | "image/png" | "application/pdf"
 */
export async function sendWhatsAppMedia(
  phone:    string,
  caption:  string,
  mediaUrl: string,
  mimeType: "image/jpeg" | "image/png" | "application/pdf" = "image/png"
): Promise<WaResult> {
  const to = normalisePhone(phone);
  const isPdf = mimeType === "application/pdf";

  const mediaType = isPdf ? "document" : "image";
  const mediaPayload = isPdf
    ? { link: mediaUrl, caption, filename: "invitation.pdf" }
    : { link: mediaUrl, caption };

  try {
    const res = await fetch(BASE_URL(), {
      method:  "POST",
      headers: headers(),
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type:    "individual",
        to,
        type:             mediaType,
        [mediaType]:      mediaPayload,
      }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error?.message ?? JSON.stringify(json));
    return { phone: to, success: true, messageId: json.messages?.[0]?.id };
  } catch (err: unknown) {
    return { phone: to, success: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Send a personalised WhatsApp message with or without card attachment.
 * If cardUrl is provided, sends as image/document; otherwise sends plain text.
 */
export async function sendWhatsAppInvitation(
  phone:   string,
  message: string,
  cardUrl?: string
): Promise<WaResult> {
  if (cardUrl) {
    const mimeType = cardUrl.toLowerCase().includes(".pdf")
      ? "application/pdf"
      : "image/png";
    return sendWhatsAppMedia(phone, message, cardUrl, mimeType);
  }
  return sendWhatsAppText(phone, message);
}

/** Bulk send with sequential processing */
export async function sendBulkWhatsApp(
  recipients: { phone: string; message: string; cardUrl?: string }[]
): Promise<WaResult[]> {
  const results: WaResult[] = [];
  for (const { phone, message, cardUrl } of recipients) {
    results.push(await sendWhatsAppInvitation(phone, message, cardUrl));
    await new Promise((r) => setTimeout(r, 200)); // ~5 msg/s – within WA rate limits
  }
  return results;
}

/** Re-export template renderer so callers only import one lib */
export { renderTemplate } from "./sms";
