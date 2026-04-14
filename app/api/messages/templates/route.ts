import { NextRequest, NextResponse } from "next/server";
import { getMessageTemplates, saveMessageTemplate } from "@/lib/db";

export async function GET() {
  try {
    const templates = await getMessageTemplates();
    return NextResponse.json(templates);
  } catch (err: unknown) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, body: msgBody } = body;
    if (!name || !msgBody) {
      return NextResponse.json({ error: "name and body are required" }, { status: 400 });
    }
    const template = await saveMessageTemplate({ name, body: msgBody });
    return NextResponse.json(template, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
