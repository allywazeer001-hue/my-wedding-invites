/**
 * Free image hosting via imgbb.com API.
 * Replaces Firebase Storage for card image uploads.
 *
 * Env var: IMGBB_API_KEY (free from https://api.imgbb.com)
 * Without a key, falls back to a local base64 data URL (cards still download,
 * but WhatsApp attachment won't have a public URL).
 */

export async function uploadImageToImgbb(base64: string): Promise<string> {
  // Works both server-side (IMGBB_API_KEY) and client-side (NEXT_PUBLIC_IMGBB_API_KEY)
  const apiKey =
    (typeof process !== "undefined" && process.env.NEXT_PUBLIC_IMGBB_API_KEY) ||
    (typeof process !== "undefined" && process.env.IMGBB_API_KEY);
  if (!apiKey) {
    throw new Error(
      "IMGBB_API_KEY not set. Get a free key at https://api.imgbb.com — it's completely free."
    );
  }

  // Strip data URL prefix if present
  const imageData = base64.replace(/^data:image\/\w+;base64,/, "");

  const form = new FormData();
  form.append("key",   apiKey);
  form.append("image", imageData);
  form.append("expiration", "0"); // never expire

  const res  = await fetch("https://api.imgbb.com/1/upload", { method: "POST", body: form });
  const json = await res.json();

  if (!res.ok || !json.success) {
    throw new Error(json.error?.message ?? "imgbb upload failed");
  }

  return json.data.url as string; // public direct URL
}

/**
 * Upload a Blob (PNG) to imgbb and return the public URL.
 */
export async function uploadBlobToImgbb(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const url = await uploadImageToImgbb(reader.result as string);
        resolve(url);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
