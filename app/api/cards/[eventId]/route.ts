import { NextRequest, NextResponse } from "next/server";
import { getCardTemplates, saveCardTemplate, deleteCardTemplate } from "@/lib/db";

interface Ctx { params: { eventId: string } }

export async function GET(_: NextRequest, { params }: Ctx) {
  try {
    const templates = await getCardTemplates(params.eventId);
    return NextResponse.json(templates);
  } catch (err: unknown) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: Ctx) {
  try {
    const body = await req.json();
    const { label, cardType, maxEntry, backgroundUrl, elements, id } = body;
    if (!label || !cardType) {
      return NextResponse.json({ error: "label and cardType are required" }, { status: 400 });
    }
    const template = await saveCardTemplate(
      params.eventId,
      { label, cardType, maxEntry: maxEntry ?? 1, backgroundUrl: backgroundUrl ?? "", elements: elements ?? [] },
      id
    );
    return NextResponse.json(template, { status: id ? 200 : 201 });
  } catch (err: unknown) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  try {
    const { searchParams } = new URL(req.url);
    const templateId = searchParams.get("templateId");
    if (!templateId) return NextResponse.json({ error: "templateId query param required" }, { status: 400 });
    await deleteCardTemplate(params.eventId, templateId);
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
