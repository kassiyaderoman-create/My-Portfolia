# Changelog

All notable changes to **LIMA OS** are documented in this file.

## [2.0.0] — 2026-12-22

**Premium Desktop Edition** — Restores the fast, pure-2D nostalgic early-2000s desktop experience, removes the experimental 3D/WebGL environment, and upgrades desktop polish, playlists, optional CRT effects, companion assistant, and Firebase real-time sync.

### Removed
- Removed experimental Three.js / WebGL 3D world (`src/world/*`, `DigitalWorldSection.tsx`), mode-switching portal UI, and `three` / `@types/three` / `@react-three/fiber` / `@react-three/drei` / `framer-motion` dependencies. Zero Firestore data was reset or deleted.

### Added & Improved
- **Wallpapers & Visual Polish:** Added original **Dreamcore Cloudroom** and **Poolcore Horizon** wallpapers, optional subtle **CRT scanlines, analog grain noise, and phosphor edge glow** overlay with intensity controls (honoring reduced motion), and smooth window **minimize, restore, and close** animations.
- **Limi 2D Companion:** Added an optional, toggleable animated 2D SVG desktop guide (`Limi2DAssistant`) with blinking eyes, floating diamond halo, quick theme/CRT/language controls, published project shortcuts, and public notices — zero AI API required.
- **Media Player Playlists:** Upgraded Media Player with named playlists (`Dreamcore Synths`, `Favorites`, `Local Audio`, plus custom playlist create/delete), shuffle & repeat modes (`off`/`all`/`one`), track reordering/removal, and two new dreamcore/poolcore Web Audio synth tracks.
- **Desktop Context Menu:** Added **Arrange Icons by Name**, quick **CRT Scanlines** toggle, and **Show Limi Assistant** toggle.
- **Firebase Sync & Hardening:** Added real-time `subscribePublishedProjects()` (`onSnapshot`) so `/admin` publishes sync live to open desktops while distinguishing `live`, genuinely `empty`, and `offline` states. Added client-side per-session analytics cooldown/deduplication (`shouldRecordAnalyticsEvent`) and exposed an explicit `private (admin-only)` folder in Media Manager matching `storage.rules`.

## [1.0.0-rc.1] — 2026-12-22

Release Candidate 1 prepares LIMA OS for production launch while transparently labeling external deployment steps that remain to be completed on the owner's live hosting/Firebase accounts (see README and release report).

### Phase 5 — Final Release Hardening
- **Desktop viewport safety:** Added `clampWindowRectToViewport` on window initialization and browser resize events so floating and snapped windows never become permanently unreachable outside the viewport; visually clamped desktop icon coordinates within the active desktop area.
- **SEO & crawl protection:**
  - Added `public/robots.txt` allowing public desktop indexing and disallowing `/admin`.
  - Added `public/sitemap.xml` listing only the public root route (`/`).
  - Generated branded `public/og-image.jpg` social card and upgraded `index.html` with Open Graph, Twitter Card, and JSON-LD `WebApplication` structured data.
  - Added dynamic `document.title`, `<link rel="canonical">`, and `og:url` synchronization when opening shareable `?project=<id>` windows.
  - Added runtime `<meta name="robots" content="noindex, nofollow, noarchive">` inside `/admin` and `X-Robots-Tag` headers in `vercel.json`.
- **Vercel & PWA optimization:**
  - Protected `robots.txt`, `sitemap.xml`, `sw.js`, `manifest.webmanifest`, `workbox-*.js`, `icon.svg`, `pwa-*.png`, `apple-touch-icon.png`, and `og-image.jpg` from SPA rewrites in `vercel.json`.
  - Added global security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`) and `Cache-Control: public, max-age=0, must-revalidate` for `/sw.js`.
  - Replaced `__dirname` with `import.meta.dirname` in `vite.config.ts`.
  - Deduplicated Workbox precache icon entries so PWA icons are precached once via `includeAssets`.
- **Firestore security & indexes:**
  - Tightened `firestore.rules` create validation on `/analytics_daily/{dateKey}` to bound optional `deviceDesktop`, `deviceMobile`, and `deviceTablet` fields to `<= 1` for non-admin creates. Deployed rules via Firebase tooling.
  - Expanded `firestore.indexes.json` with composite indexes for `notifications` (`audience ASC`, `createdAt DESC`) and `archive_items` (`visibility ASC`, `updatedAt DESC`), plus descending `createdAt` indexes for `github_sync_logs` and `backups`.
- **Testing & documentation:**
  - Updated `package.json` (`name: "lima-os"`, `version: "1.0.0-rc.1"`, added `npm test`).
  - Added `tests/core.test.ts` validating the 14 curated projects, URL safety, ID sanitization, date keys, GitHub duplicate/update detection, project merging, and EN/UZ translation key parity.
  - Guarded `import.meta.env` access in `src/firebase/config.ts` so pure helper modules run cleanly under Node (`tsx --test`).
  - Updated English (`README.md`) and Uzbek (`README_UZ.md`) documentation and created this `CHANGELOG.md`.

### Phase 4 — Advanced Features & System Polish
- Implemented PWA support (`vite-plugin-pwa`), offline banner, update-ready toast, public project offline cache, and strict SW exclusion of `/admin` and Firebase APIs.
- Added 6 themes (`sapphire`, `silver`, `olive`, `midnight`, `sakura`, `ocean`), color mode (`light`/`dark`/`auto`), reduced motion, UI scaling, window transparency, sound volume, optional desktop widgets, `Ctrl+K` System Search, Notification Center, and Personal Digital Archive.
- Added rich project detail windows with galleries, timelines, version history, tech filters, related projects, and shareable `?project=<id>` URLs.
- Upgraded GitHub synchronization with pagination, 5-minute caching, rate-limit handling, metadata update detection, and sync history logs.
- Added lazy loading for heavy desktop apps and `/admin`.

### Phase 3 — Production Backend & Admin Control Center
- Integrated Firebase Authentication (Google Sign-In), Cloud Firestore, and optional Firebase Storage.
- Built `/admin` Control Center with 14 management sections, light/dark modes, RBAC via `admins/{uid}` + verified owner email (`limalili098765@gmail.com`), security rules, and JSON backups.

### Phase 2 — Portfolio Expansion
- Populated 14 curated project records strictly matching provided names and URLs.
- Added My Computer, Web Explorer, My Pictures, Media Player, Terminal, Control Panel, and About Me applications.
- Added icon drag-and-drop, context menus, custom wallpapers, window snapping, recent apps, Start menu search, and EN/UZ localization.

### Phase 1 — Core Desktop
- Built LIMA OS nostalgic early-2000s desktop shell, boot/lock screens, draggable/resizable window manager, taskbar, system tray, live clock, persistent visitor preferences, and initial My Projects app.
