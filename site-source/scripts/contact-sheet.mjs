// Makes numbered contact sheets of a folder of photos, to review them quickly.
// usage: node contact-sheet.mjs <folder> <outDir> [perSheet=15]
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const [, , folder, outDir, per = "15"] = process.argv;
const files = fs.readdirSync(folder).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort();
fs.mkdirSync(outDir, { recursive: true });
const cols = 5, cw = 300, ch = 400, pad = 6;
const n = Number(per);
for (let s = 0; s * n < files.length; s++) {
  const chunk = files.slice(s * n, s * n + n);
  const rows = Math.ceil(chunk.length / cols);
  const layers = [];
  for (let i = 0; i < chunk.length; i++) {
    const buf = await sharp(path.join(folder, chunk[i])).rotate().resize(cw, ch, { fit: "contain", background: "#222" }).toBuffer();
    const x = (i % cols) * (cw + pad), y = Math.floor(i / cols) * (ch + pad);
    layers.push({ input: buf, left: x, top: y });
    const label = chunk[i].replace(/IMG_|\.\w+$/gi, "");
    layers.push({
      input: Buffer.from(`<svg width="${cw}" height="34"><rect width="100%" height="100%" fill="rgba(0,0,0,.6)"/><text x="8" y="25" font-size="24" fill="#fff" font-family="Arial">${label}</text></svg>`),
      left: x, top: y,
    });
  }
  await sharp({ create: { width: cols * (cw + pad), height: rows * (ch + pad), channels: 3, background: "#000" } })
    .composite(layers).jpeg({ quality: 80 }).toFile(path.join(outDir, `sheet-${s + 1}.jpg`));
}
console.log(files.length, "files ->", Math.ceil(files.length / n), "sheets");
