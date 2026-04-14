import QRCode from "qrcode";

/**
 * Build the QR payload string for a guest.
 * Format: "{eventId}:{guestId}"
 */
export function buildQRPayload(eventId: string, guestId: string): string {
  return `${eventId}:${guestId}`;
}

/**
 * Parse a QR payload back into { eventId, guestId }.
 * Returns null if the format is invalid.
 */
export function parseQRPayload(payload: string): { eventId: string; guestId: string } | null {
  const parts = payload.split(":");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  return { eventId: parts[0], guestId: parts[1] };
}

/**
 * Generate a QR code as a base64 PNG data URL (browser & Node.js compatible).
 */
export async function generateQRDataURL(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: 200,
    margin: 2,
    color: { dark: "#000000", light: "#ffffff" },
    errorCorrectionLevel: "M",
  });
}

/**
 * Generate a QR code as an SVG string (useful for server-side rendering).
 */
export async function generateQRSVG(payload: string): Promise<string> {
  return QRCode.toString(payload, { type: "svg", margin: 2 });
}
