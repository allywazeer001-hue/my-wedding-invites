import { NextResponse } from "next/server";
import { getSendJobs } from "@/lib/db";

export async function GET() {
  try {
    const jobs = await getSendJobs();
    return NextResponse.json(jobs);
  } catch (err: unknown) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
