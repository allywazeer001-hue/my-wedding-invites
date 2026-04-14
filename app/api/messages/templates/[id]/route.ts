import { NextRequest, NextResponse } from "next/server";
import { saveMessageTemplate, deleteMessageTemplate } from "@/lib/db";

interface Ctx { params: { id: string } }

export async function PUT(req: NextRequest, { params }: Ctx) {
  try {
    const body = await req.json();
    const updated = await saveMessageTemplate(body, params.id);
    return NextResponse.json(updated);
  } catch (err: unknown) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(_: NextRequest, { params }: Ctx) {
  try {
    await deleteMessageTemplate(params.id);
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
