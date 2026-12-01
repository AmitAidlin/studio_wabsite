// Light automatic product-photo edit: cleans the plain wall AND the table the product stands on
// (specks, marks, the seam line and stains), evens out their colour and gives soft, natural light.
// usage: node edit-auto.mjs <input> <output.jpg> [maskPreview.png] [--table]
import sharp from "sharp";

// options: --table  also clean the table (shelf) the product stands on: stains, seam line.
//          Use it for dark / terracotta / brown / grey products. Not for cream pieces on a white table.
const USE_TABLE = process.argv.includes("--table");
const [, , input, output, maskPreview] = process.argv.filter((a) => a !== "--table");
const LONG = 2000;

const buf = await sharp(input).rotate().resize({ width: LONG, height: LONG, fit: "inside", withoutEnlargement: true }).toBuffer();
const { width: W, height: H } = await sharp(buf).metadata();
const N = W * H;
const rgb = await sharp(buf).removeAlpha().raw().toBuffer();
const soft = await sharp(buf).blur(3).removeAlpha().raw().toBuffer(); // blurred copy for colour comparisons
const gray = (b) => sharp(b, { raw: { width: W, height: H, channels: 1 } });

const dist = (a, i, j) => {
  const dr = a[i * 3] - a[j * 3], dg = a[i * 3 + 1] - a[j * 3 + 1], db = a[i * 3 + 2] - a[j * 3 + 2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
};
const med = (arr) => arr.sort((x, y) => x - y)[arr.length >> 1];
const bw = Math.round(Math.min(W, H) * 0.03);

// ---- 1) find the plain surfaces: the wall (seeded along the top/left/right edges)
//         and the table (seeded along the bottom edge). Each is flooded from its own seeds.
const STEP = 7;   // colour change allowed between neighbouring pixels (soft shadows / light gradients)
const FAR = 48;   // maximum distance from the surface's own colour
const queue = new Int32Array(N);

function flood(seeds, ref) {
  const mask = new Uint8Array(N);
  const far = (i) => {
    const dr = soft[i * 3] - ref[0], dg = soft[i * 3 + 1] - ref[1], db = soft[i * 3 + 2] - ref[2];
    return Math.sqrt(dr * dr + dg * dg + db * db) > FAR;
  };
  let qh = 0, qt = 0;
  for (const i of seeds) if (!mask[i] && !far(i)) { mask[i] = 1; queue[qt++] = i; }
  while (qh < qt) {
    const i = queue[qh++];
    const x = i % W, y = (i / W) | 0;
    const nb = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1];
    for (const j of nb) {
      if (j < 0 || mask[j]) continue;
      if (dist(soft, i, j) > STEP || far(j)) continue;
      mask[j] = 1; queue[qt++] = j;
    }
  }
  return { mask, count: qt };
}
const refOf = (seeds) => [0, 1, 2].map((c) => med(seeds.filter((_, k) => k % 5 === 0).map((i) => soft[i * 3 + c])));

const wallSeeds = [], tableSeeds = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x;
  if (y < bw || x < bw || x >= W - bw) wallSeeds.push(i);
  if (y >= H - bw) tableSeeds.push(i);
}
const wallRef = refOf(wallSeeds);
const wall = flood(wallSeeds, wallRef);

// the table is only treated as a second surface when it is a plain, light, low-colour surface
const tableRef = refOf(tableSeeds);
const sat = (c) => { const mx = Math.max(...c), mn = Math.min(...c); return mx ? (mx - mn) / mx : 0; };
let table = { mask: new Uint8Array(N), count: 0 };
const lum = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
// The table is cleaned only with --table. A product that is nearly the colour of the table (cream ceramic on a
// white shelf) cannot be told apart from it, so for those pieces leave the flag off to avoid damaging them.
if (USE_TABLE && sat(tableRef) < 0.22 && lum(tableRef) > 120) {
  const t = flood(tableSeeds, tableRef);
  if (t.count < N * 0.6) table = t; // if it floods most of the picture it was not a table
}
const bg = new Uint8Array(N);
for (let i = 0; i < N; i++) bg[i] = wall.mask[i] | table.mask[i];
let bgCount = 0; for (let i = 0; i < N; i++) bgCount += bg[i];

// ---- 2) everything that is not wall/table is split into connected pieces. Small separate pieces
//         in the lower part of the picture (stains, marks, seam line) are not the product: remove them.
const label = new Int32Array(N);
const areas = [0];
const pieceQueue = new Int32Array(N);
for (let s = 0; s < N; s++) {
  if (bg[s] || label[s]) continue;
  const id = areas.length;
  let h = 0, t = 0;
  pieceQueue[t++] = s; label[s] = id;
  while (h < t) {
    const i = pieceQueue[h++];
    const x = i % W, y = (i / W) | 0;
    const nb = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1];
    for (const j of nb) if (j >= 0 && !bg[j] && !label[j]) { label[j] = id; pieceQueue[t++] = j; }
  }
  areas.push(t);
}
const biggest = Math.max(0, ...areas);
const keepMin = Math.max(0.012 * N, 0.15 * biggest);
const forced = new Uint8Array(N); // 255 where a mark is painted over
let removedMarks = 0;
for (let id = 1; id < areas.length; id++) if (areas[id] < keepMin) removedMarks++;
for (let i = 0; i < N; i++) if (label[i] && areas[label[i]] < keepMin && ((i / W) | 0) > H * 0.55) forced[i] = 255;

// thin things touching the product near the table: an opening (shrink, grow back) in the lower part only
{
  const prodRaw = Buffer.from(bg.map((v) => (v ? 0 : 255)));
  const eroded = await gray(await gray(prodRaw).blur(6).threshold(250).extractChannel(0).raw().toBuffer()).extractChannel(0).raw().toBuffer();
  const grown = await gray(await gray(eroded).blur(6.5).threshold(8).extractChannel(0).raw().toBuffer()).extractChannel(0).raw().toBuffer();
  for (let i = 0; i < N; i++) {
    if (((i / W) | 0) > H * 0.6 && !bg[i] && !grown[i]) forced[i] = 255;
  }
}

// ---- 3) masks: surfaces shrunk away from the product edge (no halo) + painted-over marks, feathered
const shrink = async (m) => gray(await gray(Buffer.from(m.map((v) => (v ? 255 : 0)))).blur(5).threshold(250).extractChannel(0).raw().toBuffer())
  .blur(3).extractChannel(0).raw().toBuffer();
const wallShrunk = await shrink(wall.mask);
const tableShrunk = await shrink(table.mask);
const forcedDil = await gray(await gray(Buffer.from(forced)).blur(7).threshold(25).extractChannel(0).raw().toBuffer())
  .blur(3).extractChannel(0).raw().toBuffer();
const dest = Buffer.alloc(N); // where clean surface is painted
for (let i = 0; i < N; i++) dest[i] = Math.max(wallShrunk[i], tableShrunk[i], forcedDil[i]);
if (maskPreview) await gray(dest).resize({ width: 500 }).png().toFile(maskPreview);

// ---- 4) smooth surface colour = normalized blur of that surface's own clean pixels
//         (keeps the gentle light gradients and soft shadows; marks do not bleed in)
const sigma = Math.max(20, Math.round(W / 45));
async function smoothOf(shrunk) {
  const masked = Buffer.alloc(N * 3);
  const w = Buffer.alloc(N);
  for (let i = 0; i < N; i++) {
    const m = (shrunk[i] / 255) * (1 - forcedDil[i] / 255);
    w[i] = Math.round(m * 255);
    masked[i * 3] = rgb[i * 3] * m; masked[i * 3 + 1] = rgb[i * 3 + 1] * m; masked[i * 3 + 2] = rgb[i * 3 + 2] * m;
  }
  const num = await sharp(masked, { raw: { width: W, height: H, channels: 3 } }).blur(sigma).raw().toBuffer();
  const den = await gray(w).blur(sigma).extractChannel(0).raw().toBuffer();
  return { num, den };
}
const sw = await smoothOf(wallShrunk);
const st = table.count ? await smoothOf(tableShrunk) : { num: sw.num, den: Buffer.alloc(N) };

// ---- 5) compose + soft light. Conservative on purpose (JPG has little headroom): the surfaces go to a
//         soft light grey-white that is NOT near 255, the product only gets a light touch, and
//         highlights roll off smoothly instead of clipping.
const target = [228, 226, 222];
const gainFor = (ref) => ref.map((w, c) => Math.min(1.3, Math.max(0.85, target[c] / Math.max(60, w))));
const gW = gainFor(wallRef);
const gT = table.count ? gainFor(tableRef) : gW;
const knee = (x) => (x <= 190 ? x : 190 + 52 * Math.tanh((x - 190) / 52)); // soft shoulder, max ~242
const out = Buffer.alloc(N * 3);
for (let i = 0; i < N; i++) {
  const m = dest[i] / 255;
  const dw = sw.den[i] / 255, dt = st.den[i] / 255;
  const useTable = dt > dw;
  const d = useTable ? dt : dw;
  const g = useTable ? gT : gW;
  for (let c = 0; c < 3; c++) {
    // num is colour*mask blurred, d is the mask blurred (0..1): their ratio is the local surface colour (0..255)
    const smooth = d > 0.02 ? (useTable ? st.num : sw.num)[i * 3 + c] / d : wallRef[c];
    const v = rgb[i * 3 + c] * (1 - m) + Math.min(255, smooth) * m;
    const gain = 1 + (g[c] - 1) * (0.5 + 0.5 * m); // full gain on the surfaces, 50% on the product
    out[i * 3 + c] = Math.min(255, knee(v * gain));
  }
}
await sharp(out, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 92 }).toFile(output);
console.log(`saved ${output}  (surfaces: ${Math.round((bgCount / N) * 100)}% of the picture, table ${table.count ? "found" : "not found"}, ${removedMarks} small piece(s) checked)`);
