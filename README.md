# Crystal Legends Global — O2 Wiki (VN/EN)

Bilingual (Vietnamese / English) Crystal Legends Global reference: Global heroes (released roster up to Dome + spoiled upcoming Morphling), Unique & Common Gear, visual Releases timeline and Heroes/Gear tier lists, standardized at **Orange+2 (O2) Full Gear** and cut off at the **Dome patch (2025-11-04)**.

## Design — Sunlit Sanctuary v2.1

- **Palette** — ivory `#FAF3DF`, warm cream `#F0E4C8`, dark wood `#3A2616` as the neutral base; only two accents: Autumn Gold `#D48622` and Portal Teal `#1A96AA`.
- **Prydwen-style layout** — collapsible left sidebar (collapse via the `←` button in the top utility bar), text-only brand header (`Crystal Legends` / `Global O2 Wiki`), compact `Bản Dome` + `O2` patch badge, the three sidebar groups below, a warm cream language dropdown (`Tiếng Việt` / `English`) and a mobile drawer.
- **Sidebar groups**
  - **Tra cứu / DATABASE** — Home (`Trang chủ`), Heroes (`Tướng`), Gear (`Trang bị`)
  - **Lịch phát hành / TIMELINE** — Releases (`Bản phát hành`)
  - **Bảng xếp hạng / TIER LISTS** — Hero Tier List (`Tướng` / `Heroes`) → `/tier-list/heroes`, Gear Tier List (`Trang bị` / `Gear`) → `/tier-list/gear`, both marked with the classic 3-step podium + star icon
- **Restraint** — no long reading-mode backgrounds; subtle amber/teal washes, clean panels, warm data tables and compact cards.

## Data snapshots

| Dataset | File | Count | Notes |
| --- | --- | --- | --- |
| Heroes + skills | `src/data/heroes.json` | **111 heroes** | 110 released Global heroes up to Dome (2025-11-04) + the spoiled upcoming **Morphling** (`upcoming: true`, agility, mid, 3★, `awakening: null`, full 4-skill kit) published ahead of release. Each hero has verified `position` (`front` / `mid` / `back`) and `initialStars` (`3` / `2` / `1`); no awakening previews on hero records. |
| Gear | `src/data/equipment.json` | **12 items** | `category: "unique"` — 7 Tier-1 items ending at **Dagon**; `category: "common"` — 5 released Tier-2 items (Vanguard, Veil of Discord, Oblivion Staff, Falcon Blade, Sange). Every stat line, effect and detail is bilingual (VI + EN). |
| Releases | `src/data/releases.json` | **2 curated** | Curated 3-week Release Hub with only the upcoming **Morphling (Jan 4, 2027)** teaser at index 0 (hero banner linking to `/heroes/morphling`, pending official Patch Notes, **no unconfirmed Zeus & Doomsday Envoy awakenings**) and the **Dome (Dec 14, 2026)** LIVE release (New Hero banner, Hero Balance, System Updates, Events, Bug Fixes). The 37 older pre-Dome schedule entries are not exposed as releases. |
| Release schedule source | `src/data/schedule.json` | **39 rows** | Source schedule rows retained for hero metadata/cutoff validation only; not rendered as releases. |
| Bosses (kept for future re-enablement) | `src/data/bosses.json` | **12 bosses** | Not exposed in the v2.1 UI or routes. |

### Current rules

- **Released heroes up to Dome + spoiled Morphling** — the 17 CN-future heroes and the 4 unreleased heroes (Eye of Watcher, Golem, Thorn, Spider Maiden) are absent from `heroes.json`, `/heroes`, Tier List and search. Morphling is published as an upcoming hero (`upcoming: true`) with its full skill kit on `/heroes` and `/heroes/morphling`, and stays unranked in Tier Lists.
- **Only Morphling carries an Upcoming badge** — Morphling's `/heroes` card and `/heroes/morphling` header show a subtle Portal Teal `#1A96AA` `Sắp ra mắt / Upcoming` badge; every other released hero card and detail page stays completely clean with only its existing `O2` badge and no dates. `latest`, `next-week`, `next-patch-awakening` and `awakening` tags/previews are stripped from hero records.
- **No dates next to heroes** — hero grid cards, hero detail headers and Home hero cards never display release dates.
- **Unique + Common Gear** — the 7 Tier-1 items (`Heart of Tarrasque`, `Shiva's Guard`, `Manta Style`, `Blade Mail`, `Radiance`, `Maelstrom`, `Dagon`) are `unique`; the 5 released Tier-2 items (`Vanguard`, `Veil of Discord`, `Oblivion Staff`, `Falcon Blade`, `Sange`) are `common`. The unreleased Common Gear `Faerie Fire`, `Yasha` and `Kaya` are completely removed from data, images, pages and scripts, and post-Dagon Tier-1 items stay excluded.
- **English proper names only** — Hero and Gear proper names always use their original English names in both `vi` and `en` modes. No secondary opposite-language subtitle is rendered under any Hero or Gear name.
- **True bilingual descriptions** — `heroes.json` carries Vietnamese + English skill names, descriptions and upgrade tiers for all 111 heroes (444 skills, including Morphling's 4 skills and full upgrade tiers); `equipment.json` carries Vietnamese + English section titles, stat/effect lines and summaries for all 12 gear items. English UI surfaces contain zero Vietnamese diacritics.
- **No Divine Staffs** — no staff dataset, images, tags or routes ship.
- **Verified Position & Initial Stars** — every hero carries a `position` (`front` / `mid` / `back`) checked against its skill kit and an `initialStars` tier (`3` / `2` / `1`); all post-launch limited heroes from the release schedule start at `3★`. `scripts/check-data.mjs` validates both fields on all 111 heroes; Bone Archer starts at `3★`, Morphling is mid / 3★.
- **No community links** — YouTube, Zalo, Facebook and Discord links/sections are removed from the top bar, sidebar, Home and footer.
- **Curated releases only** — `/releases` renders only the 2 curated entries in `src/data/releases.json` (Morphling Upcoming, Dome Live); the 37 pre-Dome schedule entries are not appended as releases. Search and `PAGE_SIZE = 10` pagination stay in place for future releases (pagination controls hide naturally while the total is 10 or fewer). Only curated slugs (`/releases/morphling`, `/releases/dome`) resolve; any other `/releases/:slug` shows the not-found view.
- **Boss Lab hidden** — `/lab` renders the 404 page; `src/data/bosses.json` and `src/lib/labStorage.ts` stay in the repo for future re-enablement only.

## Artwork

| Folder | Contents | Source |
| --- | --- | --- |
| `public/images/heroes/` | 111 `.jpg` (328×526) | Real portrait panel from each Global hero's Notion page (110 released heroes + Morphling, copied from the releases artwork and published on `/heroes/morphling`) |
| `public/images/equipment/` | 12 `.jpg` (415×273) | Real item artwork from each Notion equipment page (7 Unique + 5 Common); unreleased Common Gear art is deleted and re-excluded by `fetch-images` |
| `public/images/bosses/` | 9 `.jpg` + 3 `.svg` | Kept for future re-enablement; not referenced by v2.1 UI |
| `public/images/releases/` | `morphling.jpg` (328×526) | Clean portrait crop downloaded from the Morphling Notion Hero Skills page; additional official banners can be dropped here and pointed to from `src/data/releases.json` |

`scripts/fetch-images.mjs` downloads/crops missing images and writes the `image` pointers back into `src/data/*.json`. If a gear item lacks a Notion image, it writes a bespoke Sunlit Sanctuary RPG SVG fallback into `public/images/equipment/<slug>.svg`.

## Pages

- **Home (`/`)** — hero/gear masthead, unified search across Heroes + Unique Gear + Common Gear (grouped results with thumbnails and direct click-through), upcoming Morphling teaser card (links directly to `/releases/morphling`, no awakening claims) above the compact Live Dome card (links directly to `/releases/dome`), with "View all releases" going to `/releases`, four dataset counters (Heroes 111, Gear 12 = 7 Unique + 5 Common, Releases 2, Tier List), released featured hero grid and four shortcuts.
- **Heroes (`/heroes`)** — full Global roster (111: 110 released up to Dome + upcoming Morphling leading the grid with the subtle Portal Teal `Sắp ra mắt / Upcoming` badge; all other cards remain clean with only the O2 badge and no dates), search with inline clear and compact Prydwen-style icon filter buttons for Attribute (canonical red Fist STR `#C23B2B`, green Winged Foot AGI `#3E8E41`, blue Arcane Orb INT `#2484C6`), Position (3-slot formation bars: `□□■` Front, `□■□` Mid, `■□□` Back with `Hàng trước / Front` tooltips) and Initial Stars (`3★ | 2★ | 1★`) with no `*` All buttons — clicking an active button toggles it off — plus a compact Reset (with crisp 14px X icon).
- **Hero Detail (`/heroes/:slug`)** — O2 portrait header with Attribute, localized Position (`Hàng trước / Hàng giữa / Hàng sau` · `Front / Mid / Back`) and Initial Stars (`3★ / 2★ / 1★`) pills, plus a subtle Portal Teal `Sắp ra mắt / Upcoming` badge on Morphling's header only; `Kỹ năng / Skills` and `Chỉ số O2 / O2 Stats` tabs, bilingual skill cards with Ultimate accent and upgrade chips (`Cấp 1–3` in VI, `Lv 1–3` in EN), O2 base stats panel, header Gear shortcut, previous/next hero. Morphling's `/heroes/morphling` page loads all 4 skills and upgrades in VI and clean EN. No O2 Gear summary card, no awakening preview, no dates and no Boss Lab links.
- **Gear (`/gear`, also reachable via `/equipment` redirect)** — search with inline clear plus two toggle pills — Unique (gold/amber crown) and Common (clean white gem), each toggling off to show all 12 items — and a compact Reset, category badges, illustrations, English proper names with bilingual summaries and expandable VI/EN stat, skill and rune sections.
- **Releases (`/releases`, also reachable via `/schedule` redirect)** — single clean chronological List View showing only the 2 curated entries (newest first: Morphling Upcoming -> Dome Live), built to scale to 100+ entries. Each row is one compact, fully clickable horizontal card (stacked on mobile) with a lazy-loaded left thumbnail, localized status badge (Upcoming in Portal Teal `#1A96AA`, Live in Autumn Gold `#D48622`), release title, maintenance/hero date, compact 3-step stage indicator (Awakening shown only when present), 1-line highlights summary and a subtle chevron CTA linking to `/releases/<slug>`. Above the list sits a bilingual, accent-insensitive search bar with inline clear X covering release titles, new hero names, awakening hero names, balance-adjusted hero names, system updates and event titles in both VI and EN. Results paginate at `PAGE_SIZE = 10` (Previous / page numbers / Next only when more than 10 results, so hidden while there are 2 releases), with subtle year divider headers when the filtered list spans multiple years and a clean empty state; no separate Past table/section.
- **Release Detail (`/releases/:slug`)** — dedicated detail page with breadcrumb (`Releases / <Release Title>`), back link (`← Tất cả bản phát hành / ← All releases`), and a sticky right-hand table of contents on desktop linking only to the sections present in that release. Sections render in owner-approved order: New Server (only when active) -> New Hero (16:9 banner, summon rules, tactical preview) -> Awakening (only when non-empty) -> Hero Balance -> System Updates -> Events & Schedule -> Bug Fixes (or a restrained Pending Patch Notes callout when `stages.patchNotes` is false). The upcoming Morphling (Jan 4, 2027) detail shows the hero banner linking directly to `/heroes/morphling` (`Xem bộ kỹ năng Morphling` / `View Morphling Skills`) and the pending Patch Notes callout, with **no Awakening section and no Zeus / Doomsday Envoy awakening mentions**; the Dome (Dec 14, 2026) detail shows the 16:9 LIVE banner, 5 summon rules, tactical preview card linking to `/heroes/dome`, 3 balance cards, 3 system updates, 7 events and collapsible bug fixes. Only valid curated slugs (`/releases/morphling` and `/releases/dome`) resolve; any other `/releases/:slug`, including pre-Dome archive slugs, renders the not-found view.
- **Tier List (`/tier-list/heroes`, `/tier-list/gear`; `/tier-list` redirects to `/tier-list/heroes`)** — no redundant in-page Heroes/Gear pill toggle (the sidebar owns those routes). Hero Tier List opens with two wide Prydwen-style visual banner tabs (`PvP` / `Eternal Dream`, separate persisted boards, no boss sub-banner), followed directly by the search + Attribute / Position / Initial Stars icon filter bar (no `*` All buttons; active toggle clears the group; combined with AND logic) and tier rows; Morphling starts unranked in the pool (never pre-ranked). Gear Tier List uses the same search + Unique (gold) / Common (white) toggle pills (no `*` All button) + Reset above the tier rows and ranks all 12 items with real illustrations.
- **404** — `/lab` and unknown routes render the not-found page.

## Scripts

```bash
npm run sync          # fetch Notion heroes, gear (Unique + Common), schedule + write JSON incl. releases.json
npm run fetch:images  # download/crop missing artwork into public/images and update JSON pointers
node scripts/translate-data.mjs  # re-apply English proper names + VI/EN skill & gear fields from the translation cache
npm run check:cjk     # zero-CJK guard over src/, index.html and README.md
npm run check:data    # data + artwork + bilingual guard (111 heroes, 12 gear, 2 curated releases, zero VI diacritics in EN fields)
npm run build         # tsc --noEmit + vite build + SPA 404 fallback
npm run verify        # check:cjk + check:data + build
```

GitHub Pages deploy: `.github/workflows/deploy-pages.yml` runs on every push to `main` with `VITE_BASE=/crystal-legends-web/`, runs the CJK guard, builds and deploys the Pages artifact. `scripts/postbuild.mjs` writes `404.html` for unknown deep links plus static route shells (`/releases`, `/releases/<slug>` for every release such as `/releases/morphling` and `/releases/dome`, `/heroes`, every hero route such as `/heroes/morphling` and `/heroes/crimson-mars`, `/gear`, `/tier-list/...`) so those URLs return HTTP 200 directly.
