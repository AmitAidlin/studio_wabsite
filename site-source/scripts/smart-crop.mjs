// Crops a product photo to the website formats without cutting the objects:
//   portrait photo  -> 3:4  (width:height = 3:4)
//   landscape photo -> 4:3
// Only the axis that is too long is trimmed, and the window is slid to where the picture has the most "content"
// (edges / texture = the product; plain wall and table have almost none), so the trimmed strips come from empty
// wall or table. The owner's original file is never touched: this works on a buffer.
import sharp from "sharp";

export const PORTRAIT = 3 / 4;
export const LANDSCAPE = 4 / 3;

// returns { buffer (cropped, rotated upright), width, height, cropped: bool, lost: 0..1 (share of content cut) }
// forceTarget (optional): crop to this width/height ratio whatever the photo's orientation, e.g. PORTRAIT to make a
// close-up portrait crop out of a landscape photo.
export async function smartCrop(input, forceTarget) {
  const upright = await sharp(input).rotate().toBuffer();
  const { width: W, height: H } = await sharp(upright).metadata();
  const target = forceTarget ?? (H >= W ? PORTRAIT : LANDSCAPE); // wanted width / height
  const ratio = W / H;
  if (Math.abs(ratio - target) / target < 0.01) return { buffer: upright, width: W, height: H, cropped: false, lost: 0 };

  // the axis that is too long: if the picture is too tall/narrow (ratio < target) trim the height, else the width
  const trimHeight = ratio < target;
  const cropW = trimHeight ? W : Math.round(H * target);
  const cropH = trimHeight ? Math.round(W / target) : H;

  // content map on a small grey copy
  const SCALE = 300 / Math.max(W, H);
  const sw = Math.max(8, Math.round(W * SCALE)), sh = Math.max(8, Math.round(H * SCALE));
  const grey = await sharp(upright).resize(sw, sh).blur(1).greyscale().raw().toBuffer();
  const axisLen = trimHeight ? sh : sw;
  const energy = new Float64Array(axisLen);
  for (let y = 1; y < sh - 1; y++) for (let x = 1; x < sw - 1; x++) {
    const i = y * sw + x;
    const g = Math.abs(grey[i + 1] - grey[i - 1]) + Math.abs(grey[i + sw] - grey[i - sw]);
    const e = g > 14 ? g : 0; // ignore faint noise / soft shadows
    energy[trimHeight ? y : x] += e;
  }
  const win = Math.round((trimHeight ? cropH / H : cropW / W) * axisLen);
  const prefix = new Float64Array(axisLen + 1);
  for (let i = 0; i < axisLen; i++) prefix[i + 1] = prefix[i] + energy[i];
  const total = prefix[axisLen] || 1;
  let best = 0, bestScore = -1;
  const center = (axisLen - win) / 2;
  for (let o = 0; o + win <= axisLen; o++) {
    const kept = prefix[o + win] - prefix[o];
    // a tiny preference for the centred window when the content is equal
    const score = kept - Math.abs(o - center) * (total / axisLen) * 0.002;
    if (score > bestScore) { bestScore = score; best = o; }
  }
  const lost = 1 - (prefix[best + win] - prefix[best]) / total;
  const offset = Math.round((best / axisLen) * (trimHeight ? H : W));
  const left = trimHeight ? 0 : Math.min(W - cropW, offset);
  const top = trimHeight ? Math.min(H - cropH, offset) : 0;
  const buffer = await sharp(upright).extract({ left, top, width: cropW, height: cropH }).toBuffer();
  return { buffer, width: cropW, height: cropH, cropped: true, lost };
}
