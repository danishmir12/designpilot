import "server-only";

import sharp, { type Sharp } from "sharp";

export type ImageBlock = { media_type: "image/jpeg"; data: string; label: string };

/**
 * Prepares a screen for Claude vision. Claude downsizes anything over ~1568 px on the long edge,
 * which makes text on tall page screenshots unreadable, so tall screens are cut into overlapping
 * vertical slices (max 5) that are each sharp enough to read.
 */
export async function prepareImage(input: Buffer): Promise<ImageBlock[]> {
  const img = sharp(input, { failOn: "none" }).flatten({ background: "#ffffff" });
  const { width = 0, height = 0 } = await img.metadata();
  if (!width || !height) throw new Error("Could not read image dimensions.");

  const targetW = Math.min(width, 1280);
  const scale = targetW / width;
  const scaledH = Math.round(height * scale);
  const baseSliceH = Math.min(1560, Math.round(targetW * 1.2));

  const encode = async (s: Sharp) => (await s.jpeg({ quality: 85 }).toBuffer()).toString("base64");

  if (scaledH <= 1568) {
    const data = await encode(sharp(input, { failOn: "none" }).flatten({ background: "#ffffff" }).resize({ width: targetW }));
    return [{ media_type: "image/jpeg", data, label: "Full screen" }];
  }

  const resized = await sharp(input, { failOn: "none" }).flatten({ background: "#ffffff" }).resize({ width: targetW }).toBuffer();
  const overlap = Math.round(baseSliceH * 0.06);
  const count = Math.min(5, Math.ceil((scaledH - overlap) / (baseSliceH - overlap)));
  // Very long pages: grow slices so 5 of them still cover the whole page with overlap.
  const sliceH = Math.max(baseSliceH, Math.ceil((scaledH + overlap * (count - 1)) / count));
  const actualStep = count > 1 ? Math.floor((scaledH - sliceH) / (count - 1)) : 0;

  const blocks: ImageBlock[] = [];
  for (let i = 0; i < count; i++) {
    const top = Math.min(i * actualStep, scaledH - sliceH);
    const h = Math.min(sliceH, scaledH - top);
    const data = await encode(sharp(resized).extract({ left: 0, top, width: targetW, height: h }));
    const pctFrom = Math.round((top / scaledH) * 100);
    const pctTo = Math.round(((top + h) / scaledH) * 100);
    blocks.push({ media_type: "image/jpeg", data, label: `Slice ${i + 1} of ${count} (from ${pctFrom}% to ${pctTo}% down the page)` });
  }
  return blocks;
}
