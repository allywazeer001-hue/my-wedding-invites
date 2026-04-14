/**
 * POST /api/messages/send
 * Body: SendBulkRequest
 *
 * Orchestrates bulk SMS or WhatsApp delivery.
 * Runs the actual sends in the background and returns immediately with a jobId.
 */
import { NextRequest, NextResponse } from "next/server";
import { getGuests, getEvent } from "@/lib/db";
import { getMessageTemplates, createSendJob, updateSendJob } from "@/lib/db";
import { renderTemplate } from "@/lib/sms";
import type { SendBulkRequest } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const body: SendBulkRequest = await req.json();
    const { eventId, templateId, channel, attachCard = true } = body;

    if (!eventId || !templateId || !channel) {
      return NextResponse.json({ error: "eventId, templateId and channel are required" }, { status: 400 });
    }

    // Load event + guests + template
    const [event, guests, allTemplates] = await Promise.all([
      getEvent(eventId),
      getGuests(eventId),
      getMessageTemplates(),
    ]);

    if (!event) return NextResponse.json({ error: "Event not found" }, { status: 404 });

    const msgTemplate = allTemplates.find((t) => t.id === templateId);
    if (!msgTemplate) return NextResponse.json({ error: "Message template not found" }, { status: 404 });

    // Create a job record
    const job = await createSendJob({
      eventId,
      templateId,
      channel,
      totalGuests: guests.length,
      sent:        0,
      failed:      0,
      status:      "running",
      errors:      [],
      startedAt:   new Date().toISOString(),
    });

    // Fire-and-forget the actual sends (background task)
    setImmediate(async () => {
      let sent = 0;
      let failed = 0;
      const errors: string[] = [];

      for (const guest of guests) {
        const message = renderTemplate(msgTemplate.body, {
          Name:      guest.name,
          EventName: event.name,
          Date:      new Date(event.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
        });

        try {
          if (channel === "sms") {
            const { sendSMS } = await import("@/lib/sms");
            const result = await sendSMS(guest.phone, message);
            if (result.success) sent++; else { failed++; errors.push(`${guest.name}: ${result.error}`); }
          } else {
            const { sendWhatsAppInvitation } = await import("@/lib/whatsapp");
            const cardUrl = attachCard ? guest.cardUrl : undefined;
            const result  = await sendWhatsAppInvitation(guest.phone, message, cardUrl);
            if (result.success) sent++; else { failed++; errors.push(`${guest.name}: ${result.error}`); }
          }
        } catch (e: unknown) {
          failed++;
          errors.push(`${guest.name}: ${e instanceof Error ? e.message : String(e)}`);
        }
      }

      await updateSendJob(job.id, {
        sent,
        failed,
        status:     failed === guests.length ? "failed" : "done",
        errors,
        finishedAt: new Date().toISOString(),
      });
    });

    return NextResponse.json({
      jobId:   job.id,
      total:   guests.length,
      message: `Job started — sending ${channel} to ${guests.length} guests`,
    });
  } catch (err: unknown) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
