"use client";
import { useState } from "react";
import toast from "react-hot-toast";
import Button from "@/components/ui/Button";
import { fetchJson } from "@/lib/fetchJson";
import type { Guest, CardTemplate } from "@/types";

interface Props {
  guest:           Guest;
  template:        CardTemplate;
  onCardUploaded?: (url: string) => void;
}

export default function CardDownloadButton({ guest, template, onCardUploaded }: Props) {
  const [loading, setLoading] = useState<"png" | "pdf" | "upload" | null>(null);

  async function getRenderer() {
    const { generateCardBlob, downloadCardAsPNG, downloadCardAsPDF } = await import("@/lib/cardRenderer");
    return { generateCardBlob, downloadCardAsPNG, downloadCardAsPDF };
  }

  async function handlePNG() {
    setLoading("png");
    try { const { downloadCardAsPNG } = await getRenderer(); await downloadCardAsPNG(guest, template); }
    catch (err: unknown) { toast.error(err instanceof Error ? err.message : "Failed"); }
    finally { setLoading(null); }
  }

  async function handlePDF() {
    setLoading("pdf");
    try { const { downloadCardAsPDF } = await getRenderer(); await downloadCardAsPDF(guest, template); }
    catch (err: unknown) { toast.error(err instanceof Error ? err.message : "Failed"); }
    finally { setLoading(null); }
  }

  /** Generate card, upload to imgbb, save URL on guest record via API */
  async function handleUploadCard() {
    setLoading("upload");
    try {
      const { generateCardBlob }    = await getRenderer();
      const { uploadBlobToImgbb }   = await import("@/lib/imgbb");
      const blob = await generateCardBlob(guest, template);
      const url  = await uploadBlobToImgbb(blob);

      // Save the URL back to the guest record
      const res = await fetchJson(`/api/guests/${guest.eventId}/card-url`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ guestId: guest.id, cardUrl: url }),
      });
      if (!res.ok) throw new Error((res as { error: string }).error);

      onCardUploaded?.(url);
      toast.success("Card saved — ready for WhatsApp");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      <Button size="sm" variant="ghost" onClick={handlePNG} loading={loading === "png"}>PNG</Button>
      <Button size="sm" variant="ghost" onClick={handlePDF} loading={loading === "pdf"}>PDF</Button>
      <Button size="sm" variant="secondary" onClick={handleUploadCard} loading={loading === "upload"}>
        {guest.cardUrl ? "Re-upload" : "Save for WA"}
      </Button>
    </div>
  );
}
