# Crystal Legends Lab — Global O2 Database & Boss Lab (VN/EN)

Bilingual (Vietnamese / English) data web and experiment lab for **Crystal Legends Global** (Farlight Games), standardized at **Orange+2 (O2) Full Gear**.

Built with **Vite + React + TypeScript + Tailwind CSS** as a static SPA that deploys unchanged to Cloudflare Pages, Vercel or GitHub Pages.

## What is inside

| Dataset | File | Count | Notes |
| --- | --- | --- | --- |
| Heroes + skills | `src/data/heroes.json` | 132 heroes | 528 skills, 1,584 upgrade tiers, 48 heroes with Awakening sections, derived tags |
| Mythic Equipment | `src/data/equipment.json` | 21 items | 13 Tier 1 + 8 Tier 2, basic stats, skill / Rune details |
| Divine Staffs | `src/data/staffs.json` | 14 staffs | Sigils I–VII per staff |
| Release Schedule | `src/data/schedule.json` | 56 heroes | Limited window, days, Soul Chest 3 status, predicted date, notes |
| Eternal Dream Bosses | `src/data/bosses.json` | 12 bosses | Bilingual notes, Safe Comp / High-Roll Comp slots, timeline checkpoints |

All data was pulled once from the owner's public Notion into static JSON files and cleaned of every Chinese / CJK character. After that, the JSON files under `src/data/` are the single source of truth and can be edited directly.

### Pages

- **Home (`/`)** — hero search with live results, dataset counters (132 / 21 / 14 / 12), quick cards, attribute split, latest schedule entries, community links.
- **Heroes (`/heroes`)** — search, Attribute filters (Strength / Agility / Intelligence), derived tag filters (Awakening / Divine Staff / Anniversary), sorting.
- **Hero Detail (`/heroes/:slug`)** — O2 Full Gear badge, Skill 1–4 with full descriptions and numbered upgrades, Awakening section where available, O2 Base Stats panel (blank slots ready for in-game Wiki numbers), linked Divine Staff and schedule window.
- **Equipment & Staffs (`/equipment`)** — searchable, expandable grid for 21 mythic items split by Tier 1 / Tier 2 plus 14 Divine Staffs. Deep links like `/equipment#staff-versatile-knight` open the matching staff.
- **Release Schedule (`/schedule`)** — searchable, filterable, sortable table of 56 heroes with limited window, day count, Soul Chest 3 status and predicted date.
- **O2 Boss Lab (`/lab`)** — pick one of 12 Eternal Dream bosses, build a 5-hero team from the 132-hero roster, store Safe / High-Roll comps, keep a daily experiment log (date, boss, team, total damage, timeline notes, RNG reset condition) in `localStorage`, and exchange everything with **Export JSON / Import JSON**.

### Language behavior

- One-click **VN / EN** toggle in the header, persisted in `localStorage` (`crystal-legends-lab:lang`).
- UI chrome, navigation, filters, boss notes, checkpoints and lab labels are fully bilingual.
- Hero names, skills and item descriptions inside the JSON files are kept in the source language from the owner's Notion (Vietnamese) and are labelled as such in English mode.

## Commands

```bash
npm install            # install dependencies
npm run dev            # local dev server (http://127.0.0.1:5173)
npm run sync           # re-fetch Notion -> src/data/*.json (keeps existing bosses.json)
npm run sync -- --reset-bosses   # also overwrite bosses.json with the 12-boss seed
npm run fetch:initial  # alias wrapper around the same one-off fetch
npm run check:cjk      # fail if any CJK character exists in data or source
npm run build          # typecheck + production build -> dist/ (+ dist/404.html)
npm run preview        # preview the production build (http://127.0.0.1:4173)
npm run verify         # check:cjk + build
```

`npm run sync` calls the public Notion endpoints through `curl` with `User-Agent: curl/8.0` (Cloudflare blocks plain Node fetch). Hero skill pages, equipment pages and staff pages are fetched with concurrency 5 and polite delays.

## Zero-CJK policy

- `scripts/sync-notion.mjs` strips CJK ideographs, kana, hangul, CJK punctuation and full-width forms, removes leftover separators (`-`, `|`, `·` and their fullwidth variants) and empty parentheses, and asserts the result before writing.
- `scripts/check-cjk.mjs` scans `src/data`, all UI source files, `index.html` and `README.md`; it exits non-zero on any hit.
- `npm run verify` runs the guard before the production build.

## Lab data format & storage

Browser `localStorage` keys:

| Key | Content |
| --- | --- |
| `crystal-legends-lab:logs:v1` | Array of experiment logs |
| `crystal-legends-lab:comps:v1` | Saved Safe / High-Roll comps keyed by boss id |
| `crystal-legends-lab:team:v1` | Current 5-slot Team Builder state |
| `crystal-legends-lab:boss:v1` | Selected boss id |
| `crystal-legends-lab:lang` | `vi` or `en` |

Export bundle (`crystal-legends-lab-export-YYYY-MM-DD.json`):

```json
{
  "app": "Crystal Legends Lab",
  "version": 1,
  "exportedAt": "2026-12-28T01:00:00.000Z",
  "logs": [
    {
      "id": "log-...",
      "date": "2026-12-28",
      "bossId": "fuzzy-behemoth",
      "bossName": "Fuzzy Behemoth",
      "heroIds": ["3b319b6f-d193-800e-a947-deb75ef46659"],
      "heroNames": ["Roshan"],
      "totalDamage": 48500000,
      "timelineNotes": "1:15 Ult second cast · 1:40 reset RNG",
      "rngResetCondition": "Reset if the boss dodges the first Ult",
      "note": "",
      "createdAt": "2026-12-28T01:00:00.000Z"
    }
  ],
  "comps": {
    "monkey-king": {
      "safeComp": ["...", "...", "...", "...", "..."],
      "highRollComp": [null, null, null, null, null]
    }
  }
}
```

Import accepts a full bundle, a bare array of logs, or an object with only `logs` / `comps`; valid entries are merged into existing local data (same log id is replaced, otherwise appended).

## Data maintenance

`src/data/` is plain JSON and can be maintained by hand after the initial fetch:

- `heroes.json` — `heroes[]` with `slug`, `name`, `attribute` (`strength` / `agility` / `intelligence`), `tags`, `skills[]` (`slot`, `tag`, `name`, `description[]`, `upgrades[]`), `awakening[]` nodes, and `baseStats` (currently `null` placeholders).
- `equipment.json` — `items[]` with `tier` (`1` / `2`), `name`, `nameEn`, `slug`, `status`, `sections[]` (`title`, `items[]` of `{ kind, text, depth }`).
- `staffs.json` — `staffs[]` with `slug` (matches the hero slug), `name`, `status`, `sections[]`.
- `schedule.json` — `entries[]` with `name`, `attribute`, `limitedStart`, `limitedEnd`, `days`, `soulChest3StatusKey`, `soulChest3PredictedDate`, `note`, `heroSlug`.
- `bosses.json` — `bosses[]` with bilingual `notes`, `safeComp`, `highRollComp` (5 slots of hero ids or `null`), and `timelineCheckpoints`.

Running `npm run sync` again refreshes heroes, equipment, staffs and schedule from Notion and overwrites those four files; `bosses.json` is preserved unless `--reset-bosses` is passed.

## Deploy

- **Cloudflare Pages / Netlify** — build command `npm run build`, output directory `dist`. `public/_redirects` provides the SPA fallback.
- **Vercel** — import the repo; `vercel.json` rewrites deep links to `index.html`; output `dist`.
- **GitHub Pages** — set `VITE_BASE=/<repo-name>/` at build time (the workflow `.github/workflows/deploy-pages.yml` uses `/crystal-legends-web/`) and publish `dist/`. `scripts/postbuild.mjs` writes `dist/404.html` to redirect deep links such as `/heroes/roshan` to the app base with a `?redirect=` payload, and the inline restore script in `index.html` rewrites the URL before React Router (basename `import.meta.env.BASE_URL`) mounts.

## Community links

- YouTube — <https://www.youtube.com/@justplaygame96>
- Zalo — <https://zalo.me/g/qpovzy102>
- Facebook — <https://www.facebook.com/groups/dotatruyenkytq>

Data source: owner's public Notion (`tungtt96.notion.site`). Reference standard: Crystal Legends Global, Orange+2 (O2) Full Gear.
