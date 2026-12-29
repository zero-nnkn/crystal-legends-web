# Crystal Legends Global — O2 Wiki (VN/EN)

Bilingual (Vietnamese / English) Crystal Legends Global reference: released Global heroes, Unique & Common Gear, visual Releases timeline and Heroes/Gear tier lists, standardized at **Orange+2 (O2) Full Gear** and cut off at the **Dome patch (2025-11-04)**.

## Design — Sunlit Sanctuary v2.1

- **Palette** — ivory `#FAF3DF`, warm cream `#F0E4C8`, dark wood `#3A2616` as the neutral base; only two accents: Autumn Gold `#D48622` and Portal Teal `#1A96AA`.
- **Prydwen-style layout** — collapsible left sidebar (collapse via the `←` button in the top utility bar), text-only brand header (`Crystal Legends` / `Global O2 Wiki`), compact `Bản Dome` + `O2` patch badge, the three sidebar groups below, a warm cream language dropdown (`Tiếng Việt` / `English`) and a mobile drawer.
- **Sidebar groups**
  - **Tra cứu / DATABASE** — Home (`Trang chủ`), Heroes (`Tướng`), Gear (`Trang bị`)
  - **Lịch phát hành / TIMELINE** — Releases (`Bản phát hành`)
  - **Bảng xếp hạng / TIER LISTS** — Hero Tier List (`Tướng` / `Heroes`) → `/tier-list/heroes`, Gear Tier List (`Trang bị` / `Gear`) → `/tier-list/gear`
- **Restraint** — no long reading-mode backgrounds; subtle amber/teal washes, clean panels, warm data tables and compact cards.

## Data snapshots

| Dataset | File | Count | Notes |
| --- | --- | --- | --- |
| Heroes + skills | `src/data/heroes.json` | **114 heroes** | Released Global roster up to Dome (2025-11-04). No upcoming badges or awakening previews on hero records. |
| Gear | `src/data/equipment.json` | **15 items** | `category: "unique"` — 7 Tier-1 items ending at **Thần Lực Dagon**; `category: "common"` — 8 Tier-2 items. |
| Releases | `src/data/releases.json` | **1 live / 2 upcoming / 37 past** | Dome LIVE, Morphling UPCOMING (Next week), Zeus & Doomsday Envoy Awakening UPCOMING (Next patch), plus the earlier Global release archive. |
| Release archive | `src/data/schedule.json` | **39 rows** | Source schedule rows used to build the past-releases archive. |
| Bosses (kept for future re-enablement) | `src/data/bosses.json` | **12 bosses** | Not exposed in the v2.1 UI or routes. |

### Current rules

- **Released heroes up to Dome** — the upcoming Morphling and the 17 CN-future heroes are absent from `heroes.json`. Upcoming content lives only in `releases.json`.
- **No upcoming hero badges** — `latest`, `next-week`, `next-patch-awakening` and `awakening` tags/previews are stripped from hero records. Hero cards and hero detail pages show only the `O2` badge.
- **No dates next to heroes** — hero grid cards, hero detail headers and Home hero cards never display release dates.
- **Unique + Common Gear** — the 7 Tier-1 items are `unique`; the 8 Tier-2 items (`Khiên Tiên Phong`, `Khăn Che Mặt Bất Hòa`, `Trượng Trong Sáng`, `Đao Chim Ưng`, `Kiếm Rải Hoa`, `Lửa Tiên Linh`, `Dạ Xoa`, `Ánh Sáng Trí Tuệ`) are `common`. Post-Dagon Tier-1 items stay excluded.
- **No Divine Staffs** — no staff dataset, images, tags or routes ship.
- **No community links** — YouTube, Zalo, Facebook and Discord links/sections are removed from the top bar, sidebar, Home and footer.
- **Boss Lab hidden** — `/lab` renders the 404 page; `src/data/bosses.json` and `src/lib/labStorage.ts` stay in the repo for future re-enablement only.

## Artwork

| Folder | Contents | Source |
| --- | --- | --- |
| `public/images/heroes/` | 115 `.jpg` (328×526) | Real portrait panel from each Global hero's Notion page (114 released heroes + Morphling artwork used by Releases) |
| `public/images/equipment/` | 15 `.jpg` (415×273) | Real item artwork from each Notion equipment page (7 Unique + 8 Common) |
| `public/images/bosses/` | 9 `.jpg` + 3 `.svg` | Kept for future re-enablement; not referenced by v2.1 UI |
| `public/images/releases/` | optional custom banners | Drop official Facebook fanpage banners here and point `banner` in `src/data/releases.json` to the path |

`scripts/fetch-images.mjs` downloads/crops missing images and writes the `image` pointers back into `src/data/*.json`. If a gear item lacks a Notion image, it writes a bespoke Sunlit Sanctuary RPG SVG fallback into `public/images/equipment/<slug>.svg`.

## Pages

- **Home (`/`)** — hero/gear masthead, unified search across Heroes + Unique Gear + Common Gear (grouped results with thumbnails and direct click-through), compact current-release highlight card (Dome `LIVE` + link to Releases), four dataset counters (Heroes 114, Gear 15 = 7 Unique + 8 Common, Releases 40, Tier List), featured hero grid and four shortcuts.
- **Heroes (`/heroes`)** — released Global roster only (114, up to Dome), attribute filters, search, portrait cards with only the O2 badge and no dates.
- **Hero Detail (`/heroes/:slug`)** — O2 portrait header, `Kỹ năng / Skills` and `O2 Stats & Gear` tabs, skill cards with Ultimate accent and upgrade chips, O2 base stats, Gear shortcut, previous/next hero. No awakening preview, no dates and no Boss Lab links.
- **Gear (`/gear`, also reachable via `/equipment` redirect)** — filter tabs `Tất cả (15)` / `Unique Gear (7)` / `Common Gear (8)`, category badges, illustrations and expandable sections.
- **Releases (`/releases`, also reachable via `/schedule` redirect)** — two-column desktop layout with visual 16:9 release banner cards (status pill `LIVE` / `UPCOMING`, version/date labels, featured hero portraits and gear chips, bilingual summaries) and a sticky right-hand table of contents (`Current Release`, `Upcoming Release`, `Past Releases`). The past archive is compact/collapsible and searchable.
- **Tier List (`/tier-list/heroes`, `/tier-list/gear`; `/tier-list` redirects to `/tier-list/heroes`)** — route-synced `Tướng / Heroes` and `Trang bị / Gear` tabs; Heroes ranks the 114 released heroes, Gear ranks all 15 Unique + Common items with real item illustrations (plus All / Unique / Common filters). Boards persist in `localStorage`.
- **404** — `/lab` and unknown routes render the not-found page.

## Scripts

```bash
npm run sync          # fetch Notion heroes, gear (Unique + Common), schedule + write JSON incl. releases.json
npm run fetch:images  # download/crop missing artwork into public/images and update JSON pointers
npm run check:cjk     # zero-CJK guard over src/, index.html and README.md
npm run check:data    # data + artwork guard for the v2.1 rules
npm run build         # tsc --noEmit + vite build + SPA 404 fallback
npm run verify        # check:cjk + check:data + build
```

GitHub Pages deploy: `.github/workflows/deploy.yml` runs on every push to `main` with `VITE_BASE=/crystal-legends-web/`, runs the CJK guard, builds and deploys the Pages artifact.
