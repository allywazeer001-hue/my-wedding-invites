/**
 * POST /api/upload
 * Uploads an image file to imgbb.com (free) and returns the public URL.
 */
import { NextRequest, NextResponse } from "next/server";
import { uploadImageToImgbb } from "@/lib/imgbb";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });

    const bytes  = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");
    const url    = await uploadImageToImgbb(`data:${file.type};base64,${base64}`);

    return NextResponse.json({ url });
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}
