# Aidlin Design – Studio Website

Structure:

- `index.html`, `assets/`, `lovable-uploads/`, `favicon.ico`, `robots.txt`, `.nojekyll` – the built site, served by GitHub Pages from the repo root. `index.html` is the home page.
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
- `edited/` – every photo after a light edit (wall cleaned, soft light),
- `_web/` – **the photos you chose for the site**. Copy them here from `edited/`. The first photo (by file name) is the main one; with several photos the site shows small thumbnails.

After editing the Excel or the `_web` folders, run `npm run update-shop` inside `site-source` (or ask Claude), then Commit + Push.

## Update the site

```bash
cd site-source
npm install         # first time only
npm run update-shop # reads the Excel files, builds the site and copies it to the repo root
```

Notes: the site uses hash routes (`#/projects`) so page links work on GitHub Pages.
The admin / login pages need the Supabase backend configured in `site-source/src/integrations/supabase/client.ts`.
