# Upendra Gariminti — Portfolio

A single-file, self-contained portfolio site (minimalist + modern glassmorphism, emerald/teal brand).
No build step, no dependencies — just `index.html`.

## Files
- `index.html` — the whole site (HTML + CSS + JS inline)
- `Upendra_Gariminti_Product_Manager.pdf` — résumé (wired to the "Download résumé" button)
- `profile.jpg` — YOUR PHOTO. Add this file yourself (see below). Until you do, the site
  and logo show a green "U" placeholder automatically.

## Add your photo (one step)
Save your headshot as `profile.jpg` in this folder (same place as `index.html`).
Square/1:1 works best since it's shown in a circle (nav logo + hero card).
Recommended: ~600x600px, under ~300 KB. That's it — the site picks it up.

## Preview locally
Double-click `index.html`, or open it in any browser.

## Deploy free on GitHub Pages (username stays `UpendraAkki`)

1. Create a **new public repo** named exactly `UpendraAkki.github.io`.
2. Upload **all files** from this folder to the repo root (drag-and-drop in the GitHub web UI):
   `index.html`, `profile.jpg`, `og-image.png`, `share-square.png`, and the PDF.
3. Repo → **Settings → Pages** → Source: `Deploy from a branch` → Branch: `main` / `/root` → Save.
4. Wait ~1 minute → your site is live at **https://upendraakki.github.io**

## Share images (for LinkedIn / WhatsApp / X)
- `og-image.png` (1200x630) — auto-used as the link preview card (already wired in `index.html`).
- `share-square.png` (1080x1080) — square version for Instagram/WhatsApp posts.
Keep `og-image.png` in the repo root so the preview works when you paste the link.

## Add a nicer custom domain later (optional)
- Free `.me` / `.tech` via the **GitHub Student Developer Pack** (if eligible), or
- Free `upendra.is-a.dev` (via a GitHub pull request), or
- A ~₹150/yr `.xyz` from Namecheap/Porkbull.
Then: repo → Settings → Pages → **Custom domain**, and add the DNS records they show you.

## Editing content
Everything is plain text inside `index.html`. Search for the section you want (e.g. `<!-- WORK -->`)
and edit the text between the tags. To add a project, copy one `<div class="proj glass reveal">…</div>`
block and change the text/links.
