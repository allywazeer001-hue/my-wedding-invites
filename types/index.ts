// ── Enums ─────────────────────────────────────────────────────────────────────

export type CardTypeEnum = "SINGLE" | "DOUBLE" | "SPECIAL";
export type GuestStatus = "UNUSED" | "PARTIALLY_USED" | "FULLY_USED";
export type ScanAction = "SCAN_ONE" | "SCAN_ALL";
export type SmsProvider = "africastalking" | "twilio";

// ── Core Data Models ─────────────────────────────────────────────────────────

export interface Event {
  id: string;
  name: string;
  date: string; // ISO string
  organizer: string;
  createdAt: string;
  updatedAt: string;
}

export interface Guest {
  id: string;
  eventId: string;
  name: string;
  phone: string;
  externalId?: string;
  cardType: CardTypeEnum;
  maxEntry: number;
  currentEntry: number;
  status: GuestStatus;
  qrPayload: string; // "{eventId}:{guestId}"
  cardUrl?: string; // Firebase Storage URL after card is generated
  createdAt: string;
  updatedAt: string;
}

// ── Card Template ────────────────────────────────────────────────────────────

export type ElementType = "qr" | "name" | "cardtype" | "text";

export interface CanvasElement {
  id: string;                    // unique id ("qr", "name", "cardtype", or uuid for text)
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize?: number;
  fontFamily?: string;           // "Inter" | "Dancing Script" | "Playfair Display" | etc.
  color?: string;
  bold?: boolean;
  italic?: boolean;
  textAlign?: "left" | "center" | "right";
  content?: string;              // static text for type="text"
}

export interface CardTemplate {
  id: string;
  eventId: string;
  label: string;
  cardType: CardTypeEnum;
  maxEntry: number;
  backgroundUrl: string;
  elements: CanvasElement[];     // positions on 560×800 portrait canvas
  createdAt: string;
  updatedAt: string;
}

// ── Messaging ────────────────────────────────────────────────────────────────

export interface MessageTemplate {
  id: string;
  name: string;
  body: string; // supports {{Name}}, {{EventName}}, {{Date}}
  createdAt: string;
  updatedAt: string;
}

export interface SendJobRecord {
  id: string;
  eventId: string;
  templateId: string;
  channel: "sms" | "whatsapp";
  totalGuests: number;
  sent: number;
  failed: number;
  status: "pending" | "running" | "done" | "failed";
  errors: string[];
  startedAt: string;
  finishedAt?: string;
}

// ── Scan ────────────────────────────────────────────────────────────────────

export interface ScanLog {
  id: string;
  eventId: string;
  guestId: string;
  guestName: string;
  action: ScanAction;
  entriesBefore: number;
  entriesAfter: number;
  scannedAt: string;
}

export interface ScanResult {
  guest: Guest;
  requiresChoice?: boolean;
  newStatus?: GuestStatus;
  action?: string;
  error?: string;
}

// ── API request / response helpers ──────────────────────────────────────────

export interface ImportResult {
  imported: number;
  skipped: number;
  errors: string[];
}

export interface SendBulkRequest {
  eventId: string;
  templateId: string;
  channel: "sms" | "whatsapp";
  attachCard?: boolean; // WhatsApp only
}

export interface SendBulkResponse {
  jobId: string;
  total: number;
  message: string;
}
