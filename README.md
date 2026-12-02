# Aidlin Design – Studio Website

Structure:

- `index.html`, `assets/`, `shop-photos/`, `lovable-uploads/`, `favicon.ico`, `robots.txt`, `.nojekyll` – the built site, served by GitHub Pages from the repo root. `index.html` is the home page.
- `shop/` – everything for the shop: `products.xlsx`, and one folder per product (see below).
- `Projects & Exhibitions/` – `projects.xlsx` for the Projects & Exhibitions page.
- `site-source/` – the source code (Vite + React + Tailwind).
- `archive/` – old files kept for reference.

## Publish on GitHub Pages

1. Commit and push with GitHub Desktop.
2. Repo → Settings → Pages → Source: **Deploy from a branch** → Branch: `main`, folder: `/ (root)` → Save.
3. The site will be live at `https://amitaidlin.github.io/studio_wabsite/`.

## Shop products

Products are managed in `shop/products.xlsx`. Column A is the **name of the product's folder** inside `shop/`.

Each product folder contains:

- the original photos (stay on this computer, not uploaded),
- `edited/` – every photo after a light edit (wall cleaned, soft light), made by Claude,
- `_site/` – **the photos shown on the site**. Put them here at full size. They stay on your computer; the site publishes automatically cropped and compressed copies from the `shop-photos/` folder: portrait photos become 3:4 and landscape photos 4:3 (only a little is trimmed, from empty wall or table, not from the product), and files are about 85% smaller. The first photo by file name is the main one (name your main portrait photo `01...`); with several photos the product page has arrows and thumbnails.

After editing the Excel or the `_site` folders, run `npm run update-shop` inside `site-source` (or ask Claude), then Commit + Push.

## Update the site

```bash
cd site-source
npm install         # first time only
npm run update-shop # reads the Excel files, builds the site and copies it to the repo root
```

Notes: the site uses hash routes (`#/projects`) so page links work on GitHub Pages.
The admin / login pages need the Supabase backend configured in `site-source/src/integrations/supabase/client.ts`.
