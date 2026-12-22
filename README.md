> **Audit patch:** See PATCH_UZ.md for npm setup, current test results and outstanding production checks. This copy uses npm and package-lock.json, not Bun.

# LIMA OS (`1.0.0-rc.1`)

An early-2000s nostalgic interactive web desktop portfolio OS built with **React 19**, **Vite 8**, **TypeScript**, **Tailwind CSS v4**, **PWA (Workbox)**, and **Firebase** (Authentication, Cloud Firestore, and optional Firebase Storage).

> **Release status:** `1.0.0-rc.1` (Release Candidate). Public desktop, Admin Control Center, Firestore rules, SEO, PWA, and unit tests are implemented and verified. A few external items require completion on your own Firebase/Vercel/GitHub accounts — see **Release Checklist & Known Limitations** below.

---

## Architecture Overview

- **Public Desktop (`/`)**: Retro window-managed portfolio OS with boot/lock screens, 6 themes (`Sapphire`, `Silver`, `Olive`, `Midnight`, `Sakura`, `Ocean`), light/dark/auto color mode, reduced motion, UI scale, window transparency, wallpapers (built-in + custom), optional desktop widgets, `Ctrl+K` System Search, Notification Center, and English/Uzbek localization.
- **Admin Control Center (`/admin`)**: Separate modern management dashboard (lazy-loaded and excluded from public UI, sitemap, search engines, and Service Worker precaching). Authenticated exclusively via **Google Sign-In** + Firestore RBAC rules.
- **Persistence Separation**:
  - **Firestore** stores published/draft/private projects, categories, desktop config, public/private profiles, notifications, digital archive items, aggregate analytics, GitHub sync logs, backup records, activity logs, and admin records.
  - **`localStorage`** stores only visitor-specific UI preferences, Notepad text, custom local pictures, read notification IDs, offline cache of public projects, and optional browser-only draft experiments (never admin auth or shared database state).

---

## Desktop Applications

- **My Projects** — 14 curated portfolio projects + live GitHub sync, technology filters, rich project detail windows, screenshot galleries, timelines, version history, downloads, related projects, and shareable `?project=<id>` links.
- **My Computer** — virtual drives, published Personal Digital Archive browser, and system overview.
- **Web Explorer** — safe in-app browser/launcher for public websites and bookmarks.
- **My Pictures** — wallpaper gallery, custom local photo upload, and background switcher.
- **Media Player** — local audio playback and synthesized retro chimes.
- **Terminal** — LIMA OS command-line interface (supports opening apps, projects, changing themes/language).
- **Control Panel** — theme, language, UI scale, transparency, motion, sound volume, widgets, and local draft controls.
- **About Me** — creator profile synced from Firestore (`config/profile`) and GitHub.
- **Display Properties**, **Notepad**, **Calculator**, **System Information**, and **Recycle Bin**.

Heavy apps (`My Computer`, `Web Explorer`, `Media Player`, `Terminal`) and `/admin` are lazy-loaded to keep the initial desktop shell lighter.

---

## Admin Control Center (`/admin`)

14 sidebar sections:
1. **Overview** — Firestore-backed KPIs, status/activity charts, GitHub API status, recent activity, and idempotent migration for the 14 curated projects.
2. **Projects** — full CMS (`published`, `draft`, `private`), status, featured flag, reordering, categories, cover URL, screenshots, version history, downloads, soft delete, restore, and permanent delete.
3. **GitHub** — paginated sync from `https://github.com/kassiyaderoman-create` with 5-minute caching, duplicate prevention, metadata update detection, rate-limit handling, and sync history logs.
4. **Analytics** — privacy-conscious daily/monthly charts and per-project counters (admin sessions excluded).
5. **Media Manager** — Firebase Storage uploads (up to 50 MB) with previews, folders, copy URL, and delete. Gracefully disabled if Storage is unavailable.
6. **Digital Archive** — manage `published` and `private` archive records shown only to visitors when published.
7. **Notifications** — publish `public` desktop notifications or `admin`-only notices.
8. **Desktop Manager** — default wallpaper, theme, language, boot screen, and sound (`config/desktop`).
9. **Applications** — visible desktop icons, pinned Start menu apps, and custom shortcut labels.
10. **Profile** — public creator info (`config/profile`) isolated from private admin info (`config_private/profile`).
11. **Activity Logs** — append-only server-timestamped audit trail.
12. **Backups** — export/import Firestore database records as JSON with preview and confirmation. *(Binary files in Firebase Storage are not bundled in JSON exports.)*
13. **Security** — active session, authorized admin list management, and checklist.
14. **Settings** — light/dark dashboard toggle, connected Firebase metadata, and sign out.

---

## Environment Variables

See `.env.example` for all supported variables (never commit real secrets or private keys):

```env
# Required only if using server-side Gemini features in template environments
GEMINI_API_KEY="MY_GEMINI_API_KEY"
APP_URL="MY_APP_URL"

# Optional overrides if not using firebase-applet-config.json
VITE_FIREBASE_API_KEY=""
VITE_FIREBASE_AUTH_DOMAIN=""
VITE_FIREBASE_PROJECT_ID=""
VITE_FIREBASE_STORAGE_BUCKET=""
VITE_FIREBASE_MESSAGING_SENDER_ID=""
VITE_FIREBASE_APP_ID=""
VITE_FIREBASE_FIRESTORE_DATABASE_ID=""
```

---

## Local Development, Testing & Build

```bash
npm install
npm run dev       # Starts Vite dev server on port 3000
npm run test      # Runs unit tests via tsx --test tests/*.test.ts
npm run lint      # Runs TypeScript type checking (tsc --noEmit)
npm run build     # Builds production bundle + PWA service worker into dist/
npm run preview   # Previews built dist/ locally
```

---

## Firebase Setup & Admin Owner Setup

1. Ensure `firebase-applet-config.json` is present or configure the `VITE_FIREBASE_*` environment variables above.
2. In **Firebase Console → Authentication → Sign-in method**, enable **Google**.
3. In **Authentication → Settings → Authorized domains**, add `localhost` and your production Vercel domain.
4. Ensure Cloud Firestore is created using the configured database ID (`ai-studio-limaos-9e17e4ca-41d8-4361-9cd2-6c212d727520`).
5. Deploy Firestore rules and composite indexes:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes
   ```
6. To enable Media Manager uploads, enable **Firebase Storage** and deploy `storage.rules`:
   ```bash
   firebase deploy --only storage
   ```
7. Open `/admin` and sign in with the bootstrapped owner Google account:
   - **`limalili098765@gmail.com`** (must have a verified Google email token).
8. From **Overview** or **Projects**, click **Migrate 14 Initial Projects** once to seed Firestore idempotently.

---

## Vercel Deployment

1. Push the repository to GitHub and import it into Vercel.
2. Add the required `VITE_FIREBASE_*` variables in Vercel Project Settings (or rely on `firebase-applet-config.json` if intentionally committed for your public client Firebase config).
3. `vercel.json` is preconfigured to:
   - Rewrite `/`, `/admin`, `/admin/*`, and `?project=<id>` cleanly to `index.html`.
   - Pass static SEO/PWA assets (`/robots.txt`, `/sitemap.xml`, `/sw.js`, `/manifest.webmanifest`, `/workbox-*.js`, `/icon.svg`, `/pwa-*.png`, `/apple-touch-icon.png`, `/og-image.jpg`, `/assets/*`, `/src/assets/*`, `/api/*`) straight through without rewriting.
   - Add `X-Robots-Tag: noindex, nofollow, noarchive` on `/admin` and `/admin/*`.
   - Add baseline security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`).
   - Disable long-lived caching on `/sw.js`.
4. Add your production Vercel URL to **Firebase Console → Authentication → Authorized domains**.
5. Update `public/sitemap.xml` `<loc>` if you deploy on a custom domain other than `https://lima-os.vercel.app/`.

---

## Security, SEO & PWA

- **Draft/private isolation:** `firestore.rules` blocks public reads of non-published projects, private archive items, admin notifications, and `config_private/profile`.
- **Analytics bounds:** Public visitors can only submit unit (`+1`) increments on aggregate counters (including `deviceDesktop`, `deviceMobile`, `deviceTablet` create-time bounds).
- **SEO:** `index.html` includes Open Graph, Twitter Cards, `og-image.jpg`, and JSON-LD `WebApplication` schema. `public/robots.txt` disallows `/admin`. `AdminApp` injects `<meta name="robots" content="noindex, nofollow, noarchive">`.
- **PWA:** `vite-plugin-pwa` generates `manifest.webmanifest` and `sw.js` with prompt-based update toast, offline indicator, `navigateFallbackDenylist: [/^\/admin/, /^\/__\//]`, and zero caching of Firebase Auth, Firestore, or Storage traffic.

---

## Troubleshooting

- **Admin login says "Unauthorized Account":** Verify you signed in with `limalili098765@gmail.com` or an account whose UID has been added to the `admins` collection.
- **Firestore permission error on ordered queries:** Deploy `firestore.indexes.json` (`firebase deploy --only firestore:indexes`) and wait for indexes to finish building in Firebase Console.
- **Media uploads fail:** Confirm Firebase Storage is enabled in the console and `storage.rules` is deployed.
- **GitHub sync shows rate limit:** Unauthenticated GitHub API requests are capped per IP (60/hour). Wait until the reset time shown in the UI; 5-minute caching reduces repeat requests.

---

## Release Checklist & Known Limitations

- `package-lock.json` is not yet generated because the workspace uses `bun.lock`. Run `npm install --package-lock-only` locally if your CI requires `npm ci`.
- `firestore.indexes.json` and `storage.rules` should be deployed via the Firebase CLI on your target project (`firebase deploy --only firestore:indexes,storage`).
- Firestore rules unit tests against the Firebase Emulator Suite have not been executed in this container.
- The starter template packages `@google/genai`, `dotenv`, and `express` remain in `package.json` for AI Studio template compatibility.
- Update `public/sitemap.xml` to match your final custom production domain.
