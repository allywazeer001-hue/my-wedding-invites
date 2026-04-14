import { NextRequest, NextResponse } from "next/server";
import { getEvents, createEvent } from "@/lib/db";

export async function GET() {
  try {
    const events = await getEvents();
    return NextResponse.json(events);
  } catch (err: unknown) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, date, organizer } = body;
    if (!name || !date || !organizer) {
      return NextResponse.json({ error: "name, date and organizer are required" }, { status: 400 });
    }
    const event = await createEvent({ name, date, organizer });
    return NextResponse.json(event, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
