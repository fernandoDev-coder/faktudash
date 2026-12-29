import sharp from "sharp";

// Input is checked again after decoding. Keep parsers for vector files out of this flow.
export async function decodeImage(file: File, maxBytes: number, logo: boolean) {
  if (!file.size || file.size > maxBytes) throw Error("size");
  const input = Buffer.from(await file.arrayBuffer());
  const format = input.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" ? "png"
    : input.subarray(0, 3).toString("hex") === "ffd8ff" ? "jpeg"
    : logo && input.toString("ascii", 0, 4) === "RIFF" && input.toString("ascii", 8, 12) === "WEBP" ? "webp" : null;
  if (!format || file.type !== "image/" + format) throw Error("format");
  const image = sharp(input, { limitInputPixels: logo ? 16_000_000 : 25_000_000, failOn: "warning" });
  const metadata = await image.metadata();
  if (metadata.format !== format || (metadata.pages ?? 1) !== 1) throw Error("format");
  if (!logo) {
    // Exercise the decoder, but preserve the exact bytes of the original evidence.
    await image.resize(32, 32, { fit: "inside" }).raw().toBuffer();
    return input;
  }
  const clean = await image.autoOrient().resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
    .toFormat(format).toBuffer();
  if (clean.length > maxBytes) throw Error("size");
  return clean;
}

export async function validateReceipt(file: File, limit: number) {
  if (!file.size || file.size > limit) return false;
  try {
    if (file.type === "application/pdf") {
      // Structural guard only. Keep originals private and require attachment downloads.
      const start = await file.slice(0, 16).text();
      const end = await file.slice(-2048).text();
      return /^%PDF-(?:1\.[0-7]|2\.0)[\r\n]/.test(start) && /startxref\s+\d+\s+%%EOF\s*$/.test(end);
    }
    await decodeImage(file, limit, false);
    return true;
  } catch { return false; }
}
