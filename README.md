# Crystal Legends Global — O2 Wiki & Boss Lab (VN/EN)

Bilingual (Vietnamese / English) hero database, Mythic Gear reference, release schedule and Eternal Dream Boss Lab for **Crystal Legends Global** (Farlight Games), standardized at **Orange+2 (O2) Full Gear** and cut off at the **Dome patch (2025-11-04)**.

Built with **Vite + React + TypeScript + Tailwind CSS v4** as a static SPA that deploys unchanged to GitHub Pages, Cloudflare Pages or Vercel.

## Design direction (v2 final)

- **Sunlit Sanctuary palette** — ivory canvas `#FAF3DF` with a subtle amber/teal top warmth, cream sidebar/utility surfaces (`#F0E4C8` / `#F4EAD2`), warm borders (`#D4BE8E` / `#DFD0AC`) and burnished wood ink (`#3A2616` / `#4D3621`).
- **Only two accents** — Autumn Gold `#D48622` for O2 card borders, the active sidebar rail and O2 badges; Portal Teal `#1A96AA` for the active breadcrumb, latest/next-patch badges, their card borders and the Boss Lab timeline.
- **Prydwen-style desktop layout** — collapsible vertical left sidebar (collapse via the `←` button in the thin top utility bar), text-only brand header (`Crystal Legends` / `Global O2 Wiki`), compact `Bản Dome` + `O2` patch badge, clean sentence-case nav groups, thin utility bar with the `Tiếng Việt / EN` toggle and `Phòng Lab` button, and a mobile drawer.
- **No bulky list-page banner** — list pages go straight from breadcrumb to title + count divider, search + quiet filter chips, then the card grid.
- **Typography** — `Be Vietnam Pro` loaded from Google Fonts in `index.html` with the self-hosted `@fontsource/be-vietnam-pro` files as an offline-safe fallback.

## Datasets (final Global cutoff)

| Dataset | File | Count | Notes |
| --- | --- | --- | --- |
| Heroes + skills | `src/data/heroes.json` | **115 heroes** | 460 skills, 1,380 upgrade tiers, all released on or before 2025-11-04 |
| Mythic Gear | `src/data/equipment.json` | **7 items** | Only the first 7 Tier-1 items, ending at **Dagon (Thần Lực Dagon)** |
| Release Schedule | `src/data/schedule.json` | **39 heroes** | Limited window, day count, Soul Chest 3 status and predicted date |
| Eternal Dream Bosses | `src/data/bosses.json` | **12 bosses** | Bilingual notes, Safe / High-Roll comps, timeline checkpoints |

### Strict Global cutoff rules (enforced by `npm run check:data`)

- **Hero roster cutoff `2025-11-04`** — keep all launch heroes plus post-launch heroes up to **Dome** (`Mới nhất / Latest`) and **Morphling** (`Tuần sau / Next week`). The 17 CN-future heroes with a later window are removed from both `heroes.json` and `schedule.json`:
  `Weaver`, `Abyss Lord`, `Swordmaster Kenshin`, `Chen`, `Earth Spirit`, `Puppet Butcher`, `Jim`, `Gyrocopter`, `Naix`, `Phantom Assassin Reverse Blade`, `Roshan`, `Visage`, `Legion Commander`, `Batrider`, `Flame Lizard`, `Lina Nirvana`, `Black Dragon`.
- **Mythic Gear cutoff at Dagon** — keep only `Tim Rồng`, `Băng Giáp`, `Rìu Ảo Ảnh`, `Giáp Gai`, `Hào Quang`, `Vòng Xoáy`, `Thần Lực Dagon`. The 6 unreleased post-Dagon items (`Trượng U Hồn`, `Bóng Tối Hủy Diệt`, `Liềm Tà Ác`, `Lan Oán Hận`, `Cánh Bướm`, `Giáp Đỏ Thẫm`) and all Tier-2 items are excluded.
- **Awakening cutoff** — only **Zeus** and **Doomsday Envoy** are tagged `next-patch-awakening` (`Thức tỉnh bản sau / Next patch awakening`) and carry a clearly labelled next-patch preview. Every other hero has its CN awakening preview removed and no active `awakening` tag.
- **Divine Staffs not released** — the owner confirmed Crystal Legends Global does not have Divine Staffs (`Trượng Thần`) yet, so they are completely hidden/removed: no sidebar nav entry, no Home counter or shortcut, no `/staffs` route/page, no `src/data/staffs.json`, no `public/images/staffs/`, and no `divine-staff` hero tags. `/staffs` falls through to the not-found page and `check:data` asserts none of these ship.

`scripts/global-cutoff.mjs` implements these rules and is applied automatically by `scripts/sync-notion.mjs` before any JSON is written, so a future sync cannot reintroduce excluded content.

## Real artwork

Every hero, gear item and Eternal Dream boss has local artwork under `public/images/`, referenced through `${import.meta.env.BASE_URL}images/...` so it works at `/` and at `/crystal-legends-web/`.

| Folder | Files | Source |
| --- | --- | --- |
| `public/images/heroes/` | 115 `.jpg` (328×526) | Real portrait panel downloaded from each Global hero's Notion page (`type === "image"`), cropped from the 1123×609 hero screenshot to remove game UI labels |
| `public/images/equipment/` | 7 `.jpg` (415×273) | Real item artwork downloaded from each Notion equipment page and cropped to the item plate |
| `public/images/bosses/` | 9 `.jpg` + 3 `.svg` | 9 bosses mapped to real Notion hero portraits (Crimson Mars, Monkey King → Apespear, Prophet, Medusa for Naga Goddess, Queen of Pain for Seductive Queen, Doomsday Envoy for Fallen Angel, Lich Queen for Frozen Witch, Swordmaster for Torch Swordman, Demon Warlock for Frenzy Warlock); Fuzzy Behemoth, Gunboat Overlord and Wild Dragoness use bespoke palette-matched SVG illustrations |

`scripts/fetch-images.mjs` downloads/crops the images and writes the `image` pointers into `src/data/*.json`. `scripts/boss-art.mjs` holds the three bespoke boss illustrations and the boss → hero portrait map. Any equipment item without a Notion image would fall back to the same bespoke artwork pattern.

## Pages

- **Home (`/`)** — masthead with live hero search, latest-patch hero spotlight (Dome, Morphling, Zeus, Doomsday Envoy), three compact dataset counters (115 heroes, 7 Mythic Gear items, 12 bosses), featured hero grid, shortcuts, latest schedule and community links.
- **Heroes (`/heroes`)** — breadcrumb, title + count divider, search, quiet attribute chips (`Tất cả`, `Sức mạnh`, `Nhanh nhẹn`, `Trí tuệ`, `Đặt lại`) and a dense portrait-card grid (2 columns on phone, 6 on desktop, up to 8 on wide screens) with muted `STR/AGI/INT` tag, `O2` or portal badge and real portrait art.
- **Hero Detail (`/heroes/:slug`)** — framed O2 portrait summary, attribute/tags, Lab link, sticky jump tabs (`Kỹ năng / Skills`, `O2 Stats & Gear`, `Tương tác Boss / Boss Synergies`), skill cards with the Ultimate accented in amber and `Lv.1/2/3` upgrade chips, O2 base stats, Mythic Gear shortcut, schedule window and a 12-boss synergy grid that deep-links into the Lab with the hero pre-added.
- **Mythic Gear (`/equipment`)** — 7 items up to Dagon, cropped Notion art, base stats preview and expandable full sections.
- **Release Schedule (`/schedule`)** — 39 heroes up to 2025-11-04 in a sortable table with portrait thumbnails, Dome/Morphling badges, window, day count, Soul Chest 3 status and prediction.
- **Tier List (`/tier-list`)** — local, honest tier-list builder: select or drag heroes into S/A/B/C rows, saved in `localStorage` (no fabricated community ratings).
- **Boss Lab (`/lab`)** — 12-boss illustrated selector, selected-boss briefing, interactive 90-second countdown timeline (`1:30 → 0:00`) with clickable markers, interactive 5-slot formation bar with actual hero portraits, searchable portrait picker, saved Safe / High-Roll comps, daily experiment log in `localStorage` and Export / Import JSON.

## Language behavior

- Defaults to **Vietnamese**; the `Tiếng Việt / EN` toggle in the utility bar switches the full UI and persists in `localStorage` (`crystal-legends-lab:lang`).
- Hero names, skill descriptions and item text come from the owner Notion in Vietnamese and are labelled as such in English mode.
- Page `<html lang>` follows the selected language.

## Commands

```bash
npm install                # install dependencies
npm run dev                # dev server (http://127.0.0.1:5173)
npm run sync               # re-fetch Notion -> src/data/*.json with the Global cutoff applied
npm run fetch:images       # download/crop Notion artwork + bespoke boss SVG + write image pointers
npm run sync:all           # sync + fetch images (use --force on fetch:images to re-download)
npm run check:cjk          # fail if any CJK character exists in data, source, index.html or README
npm run check:data         # enforce cutoff counts, awakening tags, artwork files and zero CJK filenames
npm run build              # typecheck + production build -> dist/ (+ dist/404.html)
npm run preview            # preview the build (http://127.0.0.1:4173)
npm run verify             # check:cjk + check:data + build
```

For a GitHub Pages build use:

```bash
VITE_BASE=/crystal-legends-web/ npm run build
```

`scripts/sync-notion.mjs` calls the public Notion endpoints through `curl` with `User-Agent: curl/8.0` (Cloudflare blocks plain Node fetch). Image fetching uses the same transport and follows the Notion `/image/...` redirect with `curl -sSL`, then crops with macOS `sips`.

## GitHub Pages deployment

`.github/workflows/deploy-pages.yml` runs on every push to `main`: installs, runs `npm run check:cjk`, builds with `VITE_BASE=/crystal-legends-web/`, uploads `dist/` and deploys to GitHub Pages. `scripts/postbuild.mjs` writes `dist/404.html`, which encodes the requested path as `?redirect=...`; the inline script in `index.html` restores deep links before React Router mounts.

Live site: <https://zero-nnkn.github.io/crystal-legends-web/>

## Lab data format & storage

Browser `localStorage` keys:

| Key | Content |
| --- | --- |
| `crystal-legends-lab:logs:v1` | Array of experiment logs |
| `crystal-legends-lab:comps:v1` | Saved Safe / High-Roll comps keyed by boss id |
| `crystal-legends-lab:team:v1` | Current 5-slot formation state |
| `crystal-legends-lab:boss:v1` | Selected boss id |
| `crystal-legends-lab:lang` | `vi` or `en` |
| `crystal-legends-global:sidebar-collapsed` | Desktop sidebar collapse state |
| `crystal-legends-global:tierlist:v1` | Local tier list assignments |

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
      "heroIds": ["..."],
      "heroNames": ["Dome", "Morphling", "Zeus", "Doomsday Envoy", "Crimson Mars"],
      "totalDamage": 48500000,
      "timelineNotes": "1:15 Ult lần 2 · 0:45 reset RNG",
      "rngResetCondition": "reset nếu boss né Ult đầu",
      "note": "",
      "createdAt": "2026-12-28T01:00:00.000Z"
    }
  ],
  "comps": {
    "fuzzy-behemoth": {
      "safeComp": ["...", "...", "...", "...", "..."],
      "highRollComp": [null, null, null, null, null]
    }
  }
}
```

Import accepts a full bundle, an array of logs, or an object with just `logs` and/or `comps`; entries are merged by log id and boss id and validated against the current 115-hero roster.

## Verification

`npm run verify` covers the CJK guard, the cutoff/data/artwork guard and the production build. The release smoke checklist additionally exercises:

- real images load with `naturalWidth > 0` on Home, Heroes (all 115), Equipment (7), Schedule (39) and Lab (12 bosses, formation, comps, log thumbnails);
- desktop sidebar collapse/expand via `←` and `→`, mobile drawer open/navigate/close, 2-column mobile hero grid, no horizontal overflow from 360 px up;
- Dome and Morphling present with the right badges, all 17 CN-future heroes absent, Dagon present and post-Dagon items absent, next-patch awakening only on Zeus and Doomsday Envoy;
- no Divine Staffs anywhere: sidebar nav and Home counters shortcuts omit it, `/staffs` resolves to the not-found page, no hero carries a `divine-staff` tag, and no staff data or images exist;
- Lab flow: add 5 heroes, save comp, insert timeline markers, save log, reload persistence, Export JSON, clear, Import JSON restore, `?boss=&hero=` deep links;
- zero console errors and zero failed requests on desktop and mobile.
