"use client";
/**
 * Professional portrait card template editor.
 * Canvas: 560 × 800 px — scales to fit container.
 * Elements: qr, name, cardtype, text — all draggable and resizable.
 */
import { useState, useRef, useEffect, useCallback, useId } from "react";
import toast from "react-hot-toast";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import type { CanvasElement, CardTypeEnum, ElementType, Guest } from "@/types";

export const CANVAS_W = 560;
export const CANVAS_H = 800;

const FONTS = [
  { label: "Inter (Modern)",           value: "Inter, sans-serif" },
  { label: "Dancing Script (Script)",  value: "'Dancing Script', cursive" },
  { label: "Great Vibes (Elegant)",    value: "'Great Vibes', cursive" },
  { label: "Playfair Display (Serif)", value: "'Playfair Display', serif" },
  { label: "Montserrat (Clean)",       value: "'Montserrat', sans-serif" },
  { label: "Cormorant Garamond",       value: "'Cormorant Garamond', serif" },
];

function mkId(type: ElementType) {
  return type === "qr" ? "qr" : type === "name" ? "name" : type === "cardtype" ? "cardtype" : `text-${Date.now()}`;
}

const DEFAULT_ELEMENTS: CanvasElement[] = [
  { id: "qr",   type: "qr",   x: 190, y: 580, width: 180, height: 180 },
  { id: "name", type: "name", x: 40,  y: 380, width: 480, height: 70,
    fontSize: 42, fontFamily: "'Dancing Script', cursive", color: "#1e293b",
    bold: true, textAlign: "center" },
];

// ── Load Google Fonts ────────────────────────────────────────────────────────
function useGoogleFonts() {
  useEffect(() => {
    const id = "gfonts-card-editor";
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id   = id;
    link.rel  = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Dancing+Script:wght@400;700&family=Great+Vibes&family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Montserrat:wght@400;600&family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&display=swap";
    document.head.appendChild(link);
  }, []);
}

// ── Canvas scale hook ────────────────────────────────────────────────────────
function useCanvasScale(wrapRef: React.RefObject<HTMLDivElement>) {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    if (!wrapRef.current) return;
    const obs = new ResizeObserver(() => {
      if (!wrapRef.current) return;
      setScale(Math.min(1, wrapRef.current.offsetWidth / CANVAS_W));
    });
    obs.observe(wrapRef.current);
    return () => obs.disconnect();
  }, [wrapRef]);
  return scale;
}

// ── Element label for display ─────────────────────────────────────────────────
function elLabel(el: CanvasElement, guest?: Guest | null) {
  switch (el.type) {
    case "qr":       return null; // rendered as image
    case "name":     return guest ? guest.name : "Guest Full Name";
    case "cardtype": return guest ? guest.cardType : "SINGLE";
    case "text":     return el.content || "Custom Text";
  }
}

// ── Canvas element renderer ───────────────────────────────────────────────────
interface ElProps {
  el: CanvasElement;
  selected: boolean;
  scale: number;
  canvasRef: React.RefObject<HTMLDivElement>;
  qrDataUrl?: string;
  guest?: Guest | null;
  onSelect: () => void;
  onChange: (updated: CanvasElement) => void;
}

function CanvasEl({ el, selected, scale, canvasRef, qrDataUrl, guest, onSelect, onChange }: ElProps) {
  const dragState = useRef<{ startX: number; startY: number; elX: number; elY: number } | null>(null);
  const resizeState = useRef<{
    startX: number; startY: number;
    startW: number; startH: number;
    corner: string;
    elX: number; elY: number;
  } | null>(null);

  const getScale = useCallback(() => {
    if (!canvasRef.current) return scale;
    return canvasRef.current.getBoundingClientRect().width / CANVAS_W;
  }, [canvasRef, scale]);

  const handleDragDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).dataset.resize) return;
    e.stopPropagation();
    onSelect();
    const s = getScale();
    dragState.current = { startX: e.clientX / s, startY: e.clientY / s, elX: el.x, elY: el.y };

    const onMove = (ev: PointerEvent) => {
      if (!dragState.current) return;
      const dx = ev.clientX / s - dragState.current.startX;
      const dy = ev.clientY / s - dragState.current.startY;
      onChange({
        ...el,
        x: Math.round(Math.max(0, Math.min(CANVAS_W - el.width,  dragState.current.elX + dx))),
        y: Math.round(Math.max(0, Math.min(CANVAS_H - el.height, dragState.current.elY + dy))),
      });
    };
    const onUp = () => {
      dragState.current = null;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const handleResizeDown = (corner: string) => (e: React.PointerEvent) => {
    e.stopPropagation();
    const s = getScale();
    resizeState.current = {
      startX: e.clientX / s, startY: e.clientY / s,
      startW: el.width, startH: el.height,
      corner, elX: el.x, elY: el.y,
    };
    const onMove = (ev: PointerEvent) => {
      if (!resizeState.current) return;
      const r = resizeState.current;
      const dx = ev.clientX / s - r.startX;
      const dy = ev.clientY / s - r.startY;
      let nx = r.elX, ny = r.elY, nw = r.startW, nh = r.startH;
      if (corner.includes("e")) nw = Math.max(40, r.startW + dx);
      if (corner.includes("w")) { nw = Math.max(40, r.startW - dx); nx = r.elX + (r.startW - nw); }
      if (corner.includes("s")) nh = Math.max(20, r.startH + dy);
      if (corner.includes("n")) { nh = Math.max(20, r.startH - dy); ny = r.elY + (r.startH - nh); }
      onChange({ ...el, x: Math.round(nx), y: Math.round(ny), width: Math.round(nw), height: Math.round(nh) });
    };
    const onUp = () => {
      resizeState.current = null;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const label = elLabel(el, guest);
  const isSel = selected;

  return (
    <div
      onPointerDown={handleDragDown}
      style={{
        position: "absolute",
        left: el.x, top: el.y,
        width: el.width, height: el.height,
        cursor: "move",
        outline: isSel ? "2px solid #6366f1" : "1px dashed rgba(99,102,241,0.3)",
        boxSizing: "border-box",
        userSelect: "none",
        zIndex: isSel ? 20 : 10,
        borderRadius: el.type === "cardtype" ? 6 : 2,
      }}
    >
      {/* Content */}
      {el.type === "qr" ? (
        qrDataUrl
          ? <img src={qrDataUrl} alt="QR" style={{ width: "100%", height: "100%", objectFit: "contain", display: "block", borderRadius: 4 }} />
          : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
              background: "rgba(255,255,255,0.85)", borderRadius: 4, fontSize: 11, color: "#6366f1", fontWeight: 700, gap: 4 }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
                <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
              </svg>
              QR Code
            </div>
      ) : el.type === "cardtype" ? (
        <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: el.textAlign ?? "center",
          paddingInline: 12, background: "rgba(99,102,241,0.12)", borderRadius: 6,
          fontSize: el.fontSize ?? 13, fontFamily: el.fontFamily ?? "Inter, sans-serif",
          color: el.color ?? "#4f46e5", fontWeight: el.bold ? 700 : 600,
          fontStyle: el.italic ? "italic" : "normal" }}>
          {label}
        </div>
      ) : (
        <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center",
          justifyContent: el.textAlign ?? "center", padding: "2px 4px",
          fontSize: el.fontSize ?? 28, fontFamily: el.fontFamily ?? "Inter, sans-serif",
          color: el.color ?? "#1e293b", fontWeight: el.bold ? 700 : 400,
          fontStyle: el.italic ? "italic" : "normal",
          lineHeight: 1.2, wordBreak: "break-word" }}>
          {label}
        </div>
      )}

      {/* Resize handles (only when selected) */}
      {isSel && (
        <>
          {["nw","n","ne","e","se","s","sw","w"].map(c => {
            const isCorner = c.length === 2;
            const top  = c.includes("n") ? -5 : c.includes("s") ? "100%" : "calc(50% - 5px)";
            const left = c.includes("w") ? -5 : c.includes("e") ? "100%" : "calc(50% - 5px)";
            const cursor = `${c}-resize`;
            return (
              <div key={c} data-resize={c}
                onPointerDown={handleResizeDown(c)}
                style={{ position: "absolute", top, left, width: 10, height: 10,
                  background: "#6366f1", borderRadius: 2, cursor,
                  boxShadow: "0 0 0 1.5px white",
                  display: isCorner ? "block" : "none",
                  zIndex: 30 }}
              />
            );
          })}
        </>
      )}
    </div>
  );
}

// ── Properties panel ─────────────────────────────────────────────────────────
interface PropsPanel {
  el: CanvasElement;
  onChange: (updated: CanvasElement) => void;
  onDelete: () => void;
}
function PropertiesPanel({ el, onChange, onDelete }: PropsPanel) {
  const isText = el.type !== "qr";
  return (
    <div className="space-y-3 text-sm">
      <div className="flex items-center justify-between">
        <p className="font-semibold text-slate-700 text-xs uppercase tracking-wide">
          {el.type === "qr" ? "QR Code" : el.type === "name" ? "Guest Name" : el.type === "cardtype" ? "Card Type" : "Custom Text"}
        </p>
        <button onClick={onDelete} className="text-red-400 hover:text-red-600 text-xs">Remove</button>
      </div>

      {/* Position & size */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[10px] text-slate-400 font-medium uppercase tracking-wide block mb-1">X</label>
          <input type="number" value={Math.round(el.x)} onChange={e => onChange({ ...el, x: Number(e.target.value) })}
            className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-300" />
        </div>
        <div>
          <label className="text-[10px] text-slate-400 font-medium uppercase tracking-wide block mb-1">Y</label>
          <input type="number" value={Math.round(el.y)} onChange={e => onChange({ ...el, y: Number(e.target.value) })}
            className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-300" />
        </div>
        <div>
          <label className="text-[10px] text-slate-400 font-medium uppercase tracking-wide block mb-1">W</label>
          <input type="number" value={Math.round(el.width)} onChange={e => onChange({ ...el, width: Number(e.target.value) })}
            className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-300" />
        </div>
        <div>
          <label className="text-[10px] text-slate-400 font-medium uppercase tracking-wide block mb-1">H</label>
          <input type="number" value={Math.round(el.height)} onChange={e => onChange({ ...el, height: Number(e.target.value) })}
            className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-300" />
        </div>
      </div>

      {/* Custom text content */}
      {el.type === "text" && (
        <div>
          <label className="text-[10px] text-slate-400 font-medium uppercase tracking-wide block mb-1">Text Content</label>
          <textarea value={el.content ?? ""} onChange={e => onChange({ ...el, content: e.target.value })} rows={2}
            className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none" />
        </div>
      )}

      {/* Typography */}
      {isText && (
        <>
          <div>
            <label className="text-[10px] text-slate-400 font-medium uppercase tracking-wide block mb-1">Font</label>
            <select value={el.fontFamily ?? "Inter, sans-serif"} onChange={e => onChange({ ...el, fontFamily: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-white">
              {FONTS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-slate-400 font-medium uppercase tracking-wide block mb-1">Size</label>
              <input type="number" min={8} max={120} value={el.fontSize ?? 28}
                onChange={e => onChange({ ...el, fontSize: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-300" />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 font-medium uppercase tracking-wide block mb-1">Color</label>
              <input type="color" value={el.color ?? "#1e293b"} onChange={e => onChange({ ...el, color: e.target.value })}
                className="w-full h-8 rounded-lg border border-slate-200 cursor-pointer" />
            </div>
          </div>

          {/* Style toggles */}
          <div className="flex items-center gap-2">
            <button onClick={() => onChange({ ...el, bold: !el.bold })}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${el.bold ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-500"}`}>
              B
            </button>
            <button onClick={() => onChange({ ...el, italic: !el.italic })}
              className={`px-3 py-1.5 rounded-lg text-xs italic transition-colors ${el.italic ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-500"}`}>
              I
            </button>
            {(["left","center","right"] as const).map(a => (
              <button key={a} onClick={() => onChange({ ...el, textAlign: a })}
                title={`Align ${a}`}
                className={`p-2 rounded-lg transition-colors ${el.textAlign === a || (!el.textAlign && a === "center") ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-500"}`}>
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                  {a === "left"   && <><rect x="3" y="5" width="18" height="2" rx="1"/><rect x="3" y="11" width="12" height="2" rx="1"/><rect x="3" y="17" width="15" height="2" rx="1"/></>}
                  {a === "center" && <><rect x="3" y="5" width="18" height="2" rx="1"/><rect x="6" y="11" width="12" height="2" rx="1"/><rect x="4" y="17" width="16" height="2" rx="1"/></>}
                  {a === "right"  && <><rect x="3" y="5" width="18" height="2" rx="1"/><rect x="9" y="11" width="12" height="2" rx="1"/><rect x="6" y="17" width="15" height="2" rx="1"/></>}
                </svg>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ── Main Editor ───────────────────────────────────────────────────────────────
interface Props {
  eventId:      string;
  templateId?:  string;
  initialBg?:   string;
  initialEls?:  CanvasElement[];
  initialLabel?: string;
  previewGuest?: Guest | null;
  onSaved?:     (templateId: string) => void;
}

export default function CardTemplateEditor({
  eventId, templateId, initialBg, initialEls, initialLabel, previewGuest, onSaved,
}: Props) {
  useGoogleFonts();

  // Normalise legacy elements (id was "qr"|"name", type is new)
  function normalise(els: CanvasElement[]): CanvasElement[] {
    return els.map(el => ({
      ...el,
      type: el.type ?? (el.id === "qr" ? "qr" : "name"),
    }));
  }

  const [elements,  setElements]  = useState<CanvasElement[]>(normalise(initialEls ?? DEFAULT_ELEMENTS));
  const [bgUrl,     setBgUrl]     = useState(initialBg ?? "");
  const [label,     setLabel]     = useState(initialLabel ?? "Invitation Card");
  const [cardType,  setCardType]  = useState<CardTypeEnum>("SINGLE");
  const [maxEntry,  setMaxEntry]  = useState(1);
  const [selected,  setSelected]  = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving,    setSaving]    = useState(false);

  const wrapRef   = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const fileRef   = useRef<HTMLInputElement>(null);
  const scale     = useCanvasScale(wrapRef);
  const uid       = useId();

  const selectedEl = elements.find(e => e.id === selected) ?? null;

  function updateEl(updated: CanvasElement) {
    setElements(prev => prev.map(e => e.id === updated.id ? updated : e));
  }

  function addElement(type: ElementType) {
    // Prevent adding duplicate qr/name/cardtype
    if (type !== "text" && elements.some(e => e.type === type)) {
      toast.error(`${type} element already on canvas`);
      return;
    }
    const id  = mkId(type);
    const defaults: Record<ElementType, Partial<CanvasElement>> = {
      qr:       { width: 160, height: 160, x: 200, y: 560 },
      name:     { width: 480, height: 70,  x: 40,  y: 380, fontSize: 42, fontFamily: "'Dancing Script', cursive", color: "#1e293b", bold: true, textAlign: "center" },
      cardtype: { width: 100, height: 32,  x: 20,  y: 20,  fontSize: 13, color: "#4f46e5" },
      text:     { width: 480, height: 50,  x: 40,  y: 300, fontSize: 18, color: "#475569", textAlign: "center", content: "Your custom text here" },
    };
    const el: CanvasElement = { id, type, x: 80, y: 80, width: 160, height: 50, ...defaults[type] };
    setElements(prev => [...prev, el]);
    setSelected(id);
  }

  async function handleBgUpload(file: File) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res  = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setBgUrl(data.url);
      toast.success("Background uploaded");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const body = { label, cardType, maxEntry, backgroundUrl: bgUrl, elements, id: templateId };
      const res  = await fetch(`/api/cards/${eventId}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Template saved!");
      onSaved?.(data.id);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  const hasQr       = elements.some(e => e.type === "qr");
  const hasName     = elements.some(e => e.type === "name");
  const hasCardType = elements.some(e => e.type === "cardtype");

  return (
    <div className="space-y-4" onClick={() => setSelected(null)}>

      {/* ── Top toolbar ── */}
      <div className="flex flex-wrap gap-3 items-end" onClick={e => e.stopPropagation()}>
        <Input label="Template Name" value={label} onChange={e => setLabel(e.target.value)} className="w-44" />
        <Select label="Card Type" value={cardType}
          onChange={e => {
            const ct = e.target.value as CardTypeEnum;
            setCardType(ct);
            setMaxEntry(ct === "SINGLE" ? 1 : ct === "DOUBLE" ? 2 : maxEntry);
          }}
          options={[
            { label: "Single (1 entry)",   value: "SINGLE" },
            { label: "Double (2 entries)",  value: "DOUBLE" },
            { label: "Special (custom)",    value: "SPECIAL" },
          ]}
        />
        {cardType === "SPECIAL" && (
          <Input label="Max Entries" type="number" min={1} value={maxEntry}
            onChange={e => setMaxEntry(Number(e.target.value))} className="w-24" />
        )}
        <div className="flex gap-1.5 flex-wrap items-end">
          <Button variant="secondary" size="sm" loading={uploading} onClick={() => fileRef.current?.click()}>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            {bgUrl ? "Change BG" : "Upload BG"}
          </Button>
          {bgUrl && (
            <Button variant="ghost" size="sm" onClick={() => setBgUrl("")}>Clear BG</Button>
          )}
          <Button size="sm" loading={saving} onClick={handleSave}>Save Template</Button>
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden"
          onChange={e => { const f = e.target.files?.[0]; if (f) handleBgUpload(f); }} />
      </div>

      {/* ── Add elements toolbar ── */}
      <div className="flex flex-wrap gap-2 items-center" onClick={e => e.stopPropagation()}>
        <span className="text-xs text-slate-400 font-medium">Add:</span>
        {!hasQr && (
          <button onClick={() => addElement("qr")}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-100 text-sky-700 font-medium hover:bg-sky-100 transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <rect x="3" y="3" width="7" height="7" strokeWidth={2}/><rect x="14" y="3" width="7" height="7" strokeWidth={2}/>
              <rect x="14" y="14" width="7" height="7" strokeWidth={2}/><rect x="3" y="14" width="7" height="7" strokeWidth={2}/>
            </svg>
            QR Code
          </button>
        )}
        {!hasName && (
          <button onClick={() => addElement("name")}
            className="text-xs px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-100 text-amber-700 font-medium hover:bg-amber-100 transition-colors">
            Guest Name
          </button>
        )}
        {!hasCardType && (
          <button onClick={() => addElement("cardtype")}
            className="text-xs px-3 py-1.5 rounded-xl bg-violet-50 border border-violet-100 text-violet-700 font-medium hover:bg-violet-100 transition-colors">
            Card Type Badge
          </button>
        )}
        <button onClick={() => addElement("text")}
          className="text-xs px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 font-medium hover:bg-slate-100 transition-colors">
          + Custom Text
        </button>
      </div>

      {/* ── Canvas + Properties ── */}
      <div className="flex flex-col lg:flex-row gap-4" onClick={e => e.stopPropagation()}>

        {/* Canvas wrapper */}
        <div ref={wrapRef} className="flex-1 min-w-0">
          <div style={{ width: "100%", height: CANVAS_H * scale, position: "relative" }}>
            <div
              ref={canvasRef}
              style={{
                width: CANVAS_W, height: CANVAS_H,
                position: "absolute", top: 0, left: 0,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
                overflow: "hidden",
                background: bgUrl ? undefined : "linear-gradient(135deg, #eef2ff 0%, #f8fafc 100%)",
                borderRadius: 12,
                boxShadow: "0 4px 32px rgba(0,0,0,0.12)",
                cursor: "default",
              }}
            >
              {/* Background */}
              {bgUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={bgUrl} alt="bg" crossOrigin="anonymous"
                  style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
              )}
              {!bgUrl && (
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center",
                  justifyContent: "center", color: "#94a3b8", fontSize: 14, flexDirection: "column", gap: 8 }}>
                  <svg width="48" height="48" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round"
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  Upload your card design as background
                </div>
              )}

              {/* Elements */}
              {elements.map(el => (
                <CanvasEl
                  key={el.id} el={el} selected={selected === el.id}
                  scale={scale} canvasRef={canvasRef}
                  guest={previewGuest}
                  onSelect={() => setSelected(el.id)}
                  onChange={updateEl}
                />
              ))}
            </div>
          </div>
          <p className="text-[11px] text-slate-400 mt-2 text-center">
            {CANVAS_W} × {CANVAS_H} px · Drag elements to position · Drag corners to resize
          </p>
        </div>

        {/* Properties panel */}
        <div className="w-full lg:w-56 flex-shrink-0">
          {selectedEl ? (
            <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-card sticky top-4">
              <PropertiesPanel
                el={selectedEl}
                onChange={updateEl}
                onDelete={() => { setElements(p => p.filter(e => e.id !== selected)); setSelected(null); }}
              />
            </div>
          ) : (
            <div className="bg-slate-50 rounded-2xl border border-slate-100 p-4 text-center">
              <p className="text-xs text-slate-400">Click an element on the canvas to edit its properties</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
