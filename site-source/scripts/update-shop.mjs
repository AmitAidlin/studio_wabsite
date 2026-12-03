// Reads shop/products.xlsx, prepares the product images, rebuilds the site
// and copies the result to the repo root (the folder GitHub Pages serves).
//
// Usage (from site-source):  npm run update-shop
//
import ExcelJS from "exceljs";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { smartCrop, PORTRAIT } from "./smart-crop.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const siteSource = path.resolve(here, "..");
const repoRoot = path.resolve(siteSource, "..");
const xlsxPath = path.join(repoRoot, "shop", "products.xlsx");
const shopDir = path.join(repoRoot, "shop");
const dataFile = path.join(siteSource, "src", "data", "products.json");

const cellText = (v) => {
  if (v == null) return "";
  if (typeof v === "object") return String(v.text ?? v.result ?? "").trim();
  return String(v).trim();
};
const yes = (v) => /^(yes|y|כן|1|true)$/i.test(cellText(v));
const no = (v) => /^(no|n|לא|0|false)$/i.test(cellText(v));
const slug = (s) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "product";

const isImage = (f) => /\.(jpe?g|png|webp)$/i.test(f);

// Column A is the name of a product FOLDER inside shop/ (e.g. "black espresso"), case does not matter.
// The photos published on the site are the ones the owner put in that folder's "_site" subfolder.
function findFolder(ref) {
  if (!ref) return "";
  const w = ref.trim().toLowerCase();
  return (
    fs.readdirSync(shopDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith("_"))
      .map((d) => d.name)
      .find((n) => n.toLowerCase() === w) ?? ""
  );
}

// Returns the photos of a product: every picture in <folder>/_site (sorted by name; the first one is the main
// photo). Her files in _site are NEVER changed. For the website each photo is cropped to the site formats
// (portrait 3:4, landscape 4:3) with smartCrop - only a little is trimmed, from empty wall/table rather than from
// the product - and compressed (at most 2400px on the long side, JPEG quality 80, no metadata) into
// site-source/public/shop-photos/<folder>/. Returns { list: [{ path (relative to shop-photos/), ratio (width/height) }],
// card: path of a close-up PORTRAIT crop of the first photo when that photo is a landscape (used for the card on the
// products page; the product page itself shows the full landscape photo) }.
const photosOut = path.join(siteSource, "public", "shop-photos");
async function webPhotos(folder) {
  const dir = path.join(shopDir, folder, "_site");
  if (!fs.existsSync(dir)) return { list: [], card: "" };
  const sorted = fs.readdirSync(dir).filter(isImage).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const out = path.join(photosOut, folder);
  const list = [];
  let card = "";
  for (const f of sorted) {
    // read through a buffer: OneDrive "cloud" files can fail when libvips opens them by path
    const data = fs.readFileSync(path.join(dir, f));
    const crop = await smartCrop(data);
    const small = await sharp(crop.buffer)
      .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 80, mozjpeg: true })
      .toBuffer();
    const meta = await sharp(small).metadata();
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, path.parse(f).name + ".jpg"), small);
    const before = fs.statSync(path.join(dir, f)).size;
    console.log(`  ${folder}/${f}: ${crop.cropped ? "cropped" : "as is"} ${meta.width}x${meta.height}, ${Math.round(before / 1024)}KB -> ${Math.round(small.length / 1024)}KB`);
    if (crop.lost > 0.12) console.warn(`  note: ${folder}/${f} - the crop had to cut about ${Math.round(crop.lost * 100)}% of the picture's content; check it on the site`);
    list.push({ path: `${folder}/${path.parse(f).name}.jpg`, ratio: Math.round((meta.width / meta.height) * 10000) / 10000 });
    if (list.length === 1 && meta.width > meta.height) {
      // the main photo is a landscape: make a close-up portrait crop of it for the card
      const close = await smartCrop(data, PORTRAIT);
      const closeSmall = await sharp(close.buffer).resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 80, mozjpeg: true }).toBuffer();
      const cardName = path.parse(f).name + "-card.jpg";
      fs.writeFileSync(path.join(out, cardName), closeSmall);
      card = `${folder}/${cardName}`;
      console.log(`  ${folder}/${f}: close-up portrait crop for the card -> ${close.width}x${close.height}, ${Math.round(closeSmall.length / 1024)}KB`);
    }
  }
  return { list, card };
}
async function readProducts() {
  if (!fs.existsSync(xlsxPath)) throw new Error(`Missing ${xlsxPath}`);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(xlsxPath);
  const ws = wb.worksheets[0];

  // Columns: A image file | B name | C description | D price | E one of a kind | F show on site
  //          G stock quantity (entered by the owner) | H sold so far | I out of stock on site
  const products = [];
  const used = new Set();
  const rows = [];
  ws.eachRow((row, n) => rows.push([row, n]));
  for (const [row, n] of rows) {
    if (n === 1) continue; // header
    const name = cellText(row.getCell(2).value).replace(/\s+/g, " ");
    const image = cellText(row.getCell(1).value);
    if (!name && !image) continue; // empty row
    if (no(row.getCell(6).value)) {
      console.log(`  row ${n}: "${name}" is set to Show = no -> not on the site`);
      continue;
    }
    const price = Number(cellText(row.getCell(4).value).replace(/[^\d.]/g, ""));
    const problems = [];
    if (!name) problems.push("missing name");
    if (!image) problems.push("missing product folder name (column A)");
    if (!(price > 0)) problems.push("missing/invalid price");
    const folder = findFolder(image);
    let images = [], ratios = [], card = "";
    if (image && !folder) problems.push(`no folder named "${image}" in shop/`);
    else if (folder) {
      const photos = await webPhotos(folder);
      images = photos.list.map((p) => p.path);
      ratios = photos.list.map((p) => p.ratio);
      card = photos.card;
      // no photos yet: the product is still published, with a "photo coming soon" placeholder
      if (!images.length) console.warn(`  row ${n}: "${name}" has no photos in shop/${folder}/_site yet - published with a placeholder`);
    }
    if (problems.length) {
      console.warn(`  row ${n}: SKIPPED (${problems.join(", ")})`);
      continue;
    }
    let id = slug(name);
    for (let i = 2; used.has(id); i++) id = `${slug(name)}-${i}`;
    used.add(id);
    products.push({
      id,
      name,
      description: cellText(row.getCell(3).value),
      price,
      image: images[0] ?? "",
      images,
      ratios,
      card, // close-up portrait crop of a landscape main photo (card only), or empty
      oneOfAKind: yes(row.getCell(5).value),
      // column I is set to "yes" only after the owner approved marking it as out of stock
      outOfStock: yes(row.getCell(9).value),
    });
  }
  return products;
}

function run(cmd, args, cwd) {
  const r = spawnSync(cmd, args, { cwd, stdio: "inherit" });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(" ")} failed`);
}

function deploy() {
  const dist = path.join(siteSource, "dist");
  // clear previous build output in the repo root (never touches photos or other folders)
  const rootAssets = path.join(repoRoot, "assets");
  if (fs.existsSync(rootAssets)) {
    for (const f of fs.readdirSync(rootAssets, { withFileTypes: true })) {
      if (f.isFile()) fs.rmSync(path.join(rootAssets, f.name), { force: true });
    }
  }
  fs.rmSync(path.join(repoRoot, "products"), { recursive: true, force: true });
  fs.rmSync(path.join(repoRoot, "shop-photos"), { recursive: true, force: true });
  fs.rmSync(path.join(repoRoot, "projects"), { recursive: true, force: true });
  fs.cpSync(dist, repoRoot, { recursive: true });
  // no project photos -> don't leave an empty "projects" folder in the repo root
  const rootProjects = path.join(repoRoot, "projects");
  if (fs.existsSync(rootProjects) && fs.readdirSync(rootProjects).length === 0) fs.rmdirSync(rootProjects);
}

// ---- Projects & Exhibitions (Projects & Exhibitions/projects.xlsx) ----
// Columns: A type (Exhibition/Project/Award) | B title | C year/date | D location | E description
//          F image file (optional) | G link (optional) | H approved by owner (yes/no)
// Only rows with H = yes are published.
const pxDir = path.join(repoRoot, "Projects & Exhibitions");
const pxXlsx = path.join(pxDir, "projects.xlsx");
const pxPhotos = path.join(pxDir, "photos");
const pxPublic = path.join(siteSource, "public", "projects");
const pxData = path.join(siteSource, "src", "data", "projects.json");

async function readProjects() {
  if (!fs.existsSync(pxXlsx)) return [];
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(pxXlsx);
  const ws = wb.worksheets[0];
  const items = [];
  const used = new Set();
  ws.eachRow((row, n) => {
    if (n === 1) return;
    const title = cellText(row.getCell(2).value).replace(/\s+/g, " ");
    if (!title) return;
    if (!yes(row.getCell(8).value)) {
      console.log(`  projects row ${n}: "${title}" is not approved (H) -> not published`);
      return;
    }
    const typeRaw = cellText(row.getCell(1).value).toLowerCase();
    const type = typeRaw.startsWith("exh") ? "Exhibition" : typeRaw.startsWith("aw") ? "Award" : "Project";
    const imageName = cellText(row.getCell(6).value);
    let source = "";
    if (imageName && fs.existsSync(pxPhotos)) {
      const files = fs.readdirSync(pxPhotos);
      const want = imageName.toLowerCase();
      const found =
        files.find((f) => f.toLowerCase() === want) ??
        files.find((f) => path.parse(f).name.toLowerCase() === want && !/\(edited\)/i.test(f));
      if (!found) console.warn(`  projects row ${n}: image not found in Projects & Exhibitions/photos: ${imageName} (published without image)`);
      else {
        const edited = `${path.parse(found).name} (edited).jpg`;
        source = fs.existsSync(path.join(pxPhotos, edited)) ? edited : found;
      }
    }
    let id = slug(title);
    for (let i = 2; used.has(id); i++) id = `${slug(title)}-${i}`;
    used.add(id);
    items.push({
      id,
      type,
      title,
      date: cellText(row.getCell(3).value),
      location: cellText(row.getCell(4).value),
      description: cellText(row.getCell(5).value),
      link: cellText(row.getCell(7).value),
      source,
      image: source ? `${id}.jpg` : "",
    });
  });
  return items;
}

async function prepareProjectImages(items) {
  fs.mkdirSync(pxPublic, { recursive: true });
  for (const p of items) {
    if (!p.source) continue;
    await sharp(path.join(pxPhotos, p.source))
      .rotate()
      .resize({ width: 1000, withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toFile(path.join(pxPublic, p.image));
  }
  const keep = new Set(items.map((p) => p.image).filter(Boolean));
  for (const f of fs.readdirSync(pxPublic)) {
    if (!keep.has(f)) fs.rmSync(path.join(pxPublic, f), { force: true });
  }
}

const projectItems = await readProjects();
console.log(`\n${projectItems.length} project/exhibition item(s) will be on the site:`);
projectItems.forEach((p) => console.log(`  - [${p.type}] ${p.title} (${p.date})`));
await prepareProjectImages(projectItems);
fs.writeFileSync(pxData, JSON.stringify(projectItems.map(({ source, ...rest }) => rest), null, 2) + "\n");

fs.rmSync(photosOut, { recursive: true, force: true });
const products = await readProducts();
console.log(`\n${products.length} product(s) will be on the site:`);
products.forEach((p) => console.log(`  - ${p.name}  ₪${p.price}${p.oneOfAKind ? "  (one of a kind)" : ""}`));

fs.writeFileSync(
  dataFile,
  JSON.stringify(products, null, 2) + "\n"
);

console.log("\nBuilding the site...");
run(process.execPath, [path.join(siteSource, "node_modules", "vite", "bin", "vite.js"), "build"], siteSource);
deploy();
console.log("\nDone. Now open GitHub Desktop -> Commit -> Push.");
