/**
 * Client-side card rendering — generates a PNG/PDF/Blob from a CardTemplate.
 * Canvas: 560 × 800 (portrait). Uses html2canvas.
 */
import type { Guest, CardTemplate, CanvasElement } from "@/types";
import { generateQRDataURL } from "./qrcode";

export const CANVAS_WIDTH  = 560;
export const CANVAS_HEIGHT = 800;

// ── Font loading helper ──────────────────────────────────────────────────────
async function ensureFontsLoaded() {
  const id = "gfonts-renderer";
  if (!document.getElementById(id)) {
    const link = document.createElement("link");
    link.id   = id;
    link.rel  = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Dancing+Script:wght@400;700&family=Great+Vibes&family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Montserrat:wght@400;600&family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&display=swap";
    document.head.appendChild(link);
  }
  // Wait for fonts to be ready
  await document.fonts.ready;
}

// ── Dynamic label for each element type ─────────────────────────────────────
function resolveLabel(el: CanvasElement, guest: Guest): string {
  const type = el.type ?? (el.id === "qr" ? "qr" : "name");
  switch (type) {
    case "name":     return guest.name;
    case "cardtype": return guest.cardType;
    case "text":     return el.content ?? "";
    default:         return "";
  }
}

// ── Build hidden DOM card ────────────────────────────────────────────────────
async function buildCardElement(guest: Guest, template: CardTemplate): Promise<HTMLDivElement> {
  await ensureFontsLoaded();
  const qrDataUrl = await generateQRDataURL(guest.qrPayload || `${guest.eventId}:${guest.id}`);

  const container = document.createElement("div");
  container.style.cssText = [
    `width:${CANVAS_WIDTH}px`,
    `height:${CANVAS_HEIGHT}px`,
    "position:absolute",
    "left:-9999px",
    "top:-9999px",
    "overflow:hidden",
    "font-family:Inter,sans-serif",
    "background:#ffffff",
    "border-radius:0",
  ].join(";");

  // Background image
  if (template.backgroundUrl) {
    container.style.backgroundImage    = `url(${template.backgroundUrl})`;
    container.style.backgroundSize     = "cover";
    container.style.backgroundPosition = "center";
    container.style.backgroundRepeat   = "no-repeat";
  }

  // Render each element
  for (const el of template.elements) {
    const type = el.type ?? (el.id === "qr" ? "qr" : "name");
    const div  = document.createElement("div");
    div.style.cssText = [
      "position:absolute",
      `left:${el.x}px`,
      `top:${el.y}px`,
      `width:${el.width}px`,
      `height:${el.height}px`,
      "box-sizing:border-box",
      "overflow:hidden",
    ].join(";");

    if (type === "qr") {
      const img = document.createElement("img");
      img.crossOrigin = "anonymous";
      img.src = qrDataUrl;
      img.style.cssText = "width:100%;height:100%;object-fit:contain;display:block";
      div.appendChild(img);
    } else {
      const label = resolveLabel(el, guest);
      div.style.display         = "flex";
      div.style.alignItems      = "center";
      div.style.justifyContent  =
        el.textAlign === "left" ? "flex-start" :
        el.textAlign === "right" ? "flex-end" : "center";
      div.style.textAlign       = el.textAlign ?? "center";
      div.style.fontSize        = `${el.fontSize ?? 28}px`;
      div.style.fontFamily      = el.fontFamily ?? "Inter, sans-serif";
      div.style.fontWeight      = el.bold ? "700" : "400";
      div.style.fontStyle       = el.italic ? "italic" : "normal";
      div.style.color           = el.color ?? "#1e293b";
      div.style.lineHeight      = "1.2";
      div.style.wordBreak       = "break-word";
      div.style.padding         = type === "cardtype" ? "0 10px" : "2px 4px";

      if (type === "cardtype") {
        div.style.background    = "rgba(99,102,241,0.12)";
        div.style.borderRadius  = "6px";
        div.style.fontWeight    = "700";
        div.style.color         = el.color ?? "#4f46e5";
      }

      div.textContent = label;
    }

    container.appendChild(div);
  }

  document.body.appendChild(container);
  return container;
}

// ── Capture ──────────────────────────────────────────────────────────────────
async function captureToCanvas(element: HTMLDivElement): Promise<HTMLCanvasElement> {
  const { default: html2canvas } = await import("html2canvas");
  return html2canvas(element, {
    useCORS:    true,
    allowTaint: false,
    scale:      2,
    width:      CANVAS_WIDTH,
    height:     CANVAS_HEIGHT,
    logging:    false,
  });
}

// ── Public exports ────────────────────────────────────────────────────────────

/** Download the card as a PNG file. */
export async function downloadCardAsPNG(guest: Guest, template: CardTemplate): Promise<void> {
  const el = await buildCardElement(guest, template);
  try {
    const canvas = await captureToCanvas(el);
    const link   = document.createElement("a");
    link.download = `invite-${guest.name.replace(/\s+/g, "-")}.png`;
    link.href     = canvas.toDataURL("image/png");
    link.click();
  } finally {
    document.body.removeChild(el);
  }
}

/** Download the card as a PDF. */
export async function downloadCardAsPDF(guest: Guest, template: CardTemplate): Promise<void> {
  const el = await buildCardElement(guest, template);
  try {
    const canvas  = await captureToCanvas(el);
    const { jsPDF } = await import("jspdf");
    const pdf = new jsPDF({ orientation: "portrait", unit: "px", format: [CANVAS_WIDTH, CANVAS_HEIGHT] });
    pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    pdf.save(`invite-${guest.name.replace(/\s+/g, "-")}.pdf`);
  } finally {
    document.body.removeChild(el);
  }
}

/** Generate card and return as PNG Blob (for upload). */
export async function generateCardBlob(guest: Guest, template: CardTemplate): Promise<Blob> {
  const el = await buildCardElement(guest, template);
  try {
    const canvas = await captureToCanvas(el);
    return new Promise((resolve, reject) => {
      canvas.toBlob(b => b ? resolve(b) : reject(new Error("toBlob failed")), "image/png");
    });
  } finally {
    document.body.removeChild(el);
  }
}
