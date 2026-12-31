# Atoms — Interactive Notes

Clean, interactive, exam-ready revision notes for **Class 12 Physics, Chapter 12** (NCERT, *Atoms*), built as a tiny static site with zero dependencies and no build step.

> Open `index.html` directly in a browser — everything works offline.

## What’s inside

- **9 sections** covering the whole chapter (the story so far → alpha-particle scattering → electron orbits & classical collapse → Bohr’s model → hydrogen energy levels → line spectra → de Broglie’s standing waves → limitations, Points to Ponder & summary → exam room).
- **4 interactive labs**
  - Rutherford scattering: α-particle trajectory past a nucleus with sliders for impact parameter, α energy and target nucleus (numerical integration of the Coulomb-repulsion orbit) plus a live θ–b graph and presets
  - Bohr orbit explorer: slide n = 1…6 and see rₙ, vₙ, Eₙ, ionisation energy and the energy-level ladder update
  - Hydrogen line generator: pick nᵢ → n_f and get ΔE, wavelength, frequency, colour, visible-spectrum position and the transition diagram
  - Standing-wave orbit: whole numbers of de Broglie wavelengths close into a standing wave; half numbers misfit and cancel
- **Pudding-or-nucleus hero switch** (Thomson 1898 ↔ Rutherford 1911)
- **All 4 NCERT worked examples** (12.1–12.4) developed step by step inside the sections
- **Formula sheet**, constants, scaling cheat sheet, unit traps, dimensions table, and all seven “Points to Ponder” with worked answers
- **10-question quiz** with instant feedback, explanations, score and review
- **All 9 NCERT end-of-chapter exercises** worked out step by step
- Print-friendly stylesheet, reduced-motion support, keyboard-accessible controls and a mobile layout
- Self-hosted fonts (Fraunces, Manrope, JetBrains Mono) — no CDN, no trackers, no fonts loaded from third parties

## Project structure

```text
.
├── index.html          # The whole chapter
├── styles.css          # Design system, responsive rules, print styles
├── script.js           # Labs, graphs, quiz — vanilla JavaScript
├── assets/fonts/       # Self-hosted woff2 font files
├── 404.html            # Friendly not-found page (Cloudflare Pages serves it automatically)
├── _headers            # Security headers, CSP and cache rules (Cloudflare Pages)
├── wrangler.toml       # Cloudflare Pages direct-upload configuration
├── robots.txt
└── README.md
```

## Run locally

No install or build required.

```bash
# Option 1 — just open the file
open index.html            # macOS
xdg-open index.html        # Linux

# Option 2 — serve it if you want a local URL
python3 -m http.server 8000
# → http://localhost:8000
```

## Deploy to Cloudflare Pages

### Option A — Git integration (recommended)

Every push to `main` redeploys automatically.

1. Go to **Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. Pick the repository `mavis-orleans/atoms-notes`.
3. Use these build settings:
   - **Framework preset:** `None`
   - **Build command:** leave empty
   - **Build output directory:** `/`
4. Click **Save and Deploy**.

No environment variables are needed.

### Option B — Direct upload with Wrangler

```bash
npx wrangler login
npx wrangler pages deploy
```

`wrangler.toml` already sets the project name (`atoms-notes`) and the output directory (`.`), so no extra flags are required. The first run creates the Pages project.

After the first deploy, the site is available at `https://atoms-notes.pages.dev` (or the project name chosen in the dashboard).

## Cloudflare Pages configuration

- **`_headers`** adds `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` and a strict `Content-Security-Policy` (only same-origin scripts, self-hosted fonts, and inline styles for the SVG/lab styling).
- Font files under `/assets/fonts/*` are cached for one year (`immutable`); CSS and JS are always revalidated so updates appear immediately.
- **`wrangler.toml`** sets `pages_build_output_dir = "."`.
- **`404.html`** is picked up automatically for unknown paths.

## Notes

- Built from the NCERT Class 12 Physics Part II chapter *Atoms* (Reprint 2026–27). The chapter is the rationalised edition: it covers §12.1–12.6 and Exercises 12.1–12.9, with no separate spectral-series section or Rydberg formula — the named series in the line-generator lab are clearly marked as standard extra nomenclature.
- Made for understanding first, marks second.
