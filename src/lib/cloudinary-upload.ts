/**
 * Browser-side Cloudinary helpers, shared by the property photo uploader and
 * the agency logo upload. The signature comes from POST /api/uploads/signature,
 * so the API secret never reaches the browser.
 */

export type UploadSignature = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  allowedFormats: string;
};

export type UploadedImage = { url: string; publicId: string | null };

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB (Cloudinary free plan limit)

/**
 * Checks the file's first bytes, not just its name / reported MIME type, so a
 * renamed file (e.g. "photo.jpg" that is really a PDF or script) is refused before
 * upload. Cloudinary and the server check again; this just gives a quick error.
 */
export async function isRealImageFile(file: File): Promise<boolean> {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const startsWith = (sig: number[], offset = 0) => sig.every((b, i) => bytes[offset + i] === b);

  const jpeg = startsWith([0xff, 0xd8, 0xff]);
  const png = startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  // "RIFF" .... "WEBP"
  const webp = startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8);
  return jpeg || png || webp;
}

/** Returns an error message, or null when the file can be uploaded. */
export async function checkImageFile(file: File): Promise<string | null> {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return "only JPG, PNG or WebP images are allowed.";
  if (file.size > MAX_IMAGE_BYTES) return "file is larger than 10 MB.";
  if (file.size === 0 || !(await isRealImageFile(file))) return "this file isn't a valid image.";
  return null;
}

export async function getUploadSignature(): Promise<UploadSignature> {
  const res = await fetch("/api/uploads/signature", { method: "POST" });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Could not start the upload. Please try again.");
  }
  return (await res.json()) as UploadSignature;
}

/** Direct browser → Cloudinary upload with progress (fetch has no upload progress). */
export function uploadToCloudinary(
  file: File,
  sig: UploadSignature,
  onProgress: (percent: number) => void,
): Promise<UploadedImage> {
  return new Promise((resolve, reject) => {
    const data = new FormData();
    data.append("file", file);
    data.append("api_key", sig.apiKey);
    data.append("timestamp", String(sig.timestamp));
    data.append("signature", sig.signature);
    data.append("folder", sig.folder);
    data.append("allowed_formats", sig.allowedFormats);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      let body: { secure_url?: string; public_id?: string; error?: { message?: string } } = {};
      try {
        body = JSON.parse(xhr.responseText) as typeof body;
      } catch {
        // handled below
      }
      if (xhr.status >= 200 && xhr.status < 300 && body.secure_url && body.public_id) {
        resolve({ url: body.secure_url, publicId: body.public_id });
      } else {
        reject(new Error(body.error?.message ?? "Upload failed"));
      }
    };
    xhr.onerror = () => reject(new Error("Network error — check your connection"));
    xhr.send(data);
  });
}
