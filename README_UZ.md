> **Audit tuzatish nusxasi:** npm o’rnatish, haqiqiy test natijalari va qolgan tekshiruvlar uchun PATCH_UZ.md faylini o’qing. Bu nusxa npm va package-lock.json ishlatadi.

# LIMA OS (`1.0.0-rc.1`)

**React 19**, **Vite 8**, **TypeScript**, **Tailwind CSS v4**, **PWA (Workbox)** va **Firebase** (Authentication, Cloud Firestore va ixtiyoriy Firebase Storage) asosida yaratilgan 2000-yillar boshidagi nostalgik ish stoli portfolio tizimi.

> **Reliz holati:** `1.0.0-rc.1` (Release Candidate). Ommaviy ish stoli, Administrator paneli, Firestore qoidalari, SEO, PWA va unit testlar tayyor va tekshirilgan. Ba’zi tashqi qadamlar sizning Firebase/Vercel/GitHub akkauntingizda yakunlanishi kerak (pastdagi **Reliz nazorat ro‘yxati** bo‘limiga qarang).

---

## Arxitektura

- **Ommaviy Ish Stoli (`/`)**: Yuklanish/qulflash ekranlari, 6 ta mavzu (`Sapphire`, `Silver`, `Olive`, `Midnight`, `Sakura`, `Ocean`), yorug‘/qorong‘i/avto rejim, harakatni kamaytirish (reduced motion), UI masshtabi, oyna shaffofligi, fon rasmlari, ixtiyoriy vidjetlar, `Ctrl+K` Tizim Qidiruvi, Bildirishnomalar Markazi va O‘zbek/Ingliz tillari.
- **Administrator Paneli (`/admin`)**: Alohida boshqaruv paneli (lazy-loaded; ommaviy UI, sitemap, qidiruv tizimlari va Service Worker keshidan chiqarilgan). Faqat **Google Sign-In** va Firestore RBAC qoidalari orqali ochiladi.
- **Ma’lumotlarni ajratish**:
  - **Firestore** — loyihalar, kategoriyalar, ish stoli sozlamalari, ommaviy/maxfiy profil, bildirishnomalar, raqamli arxiv, umumiy analitika, GitHub sinxron jurnallari, zaxira yozuvlari, faollik jurnali va adminlar ro‘yxati.
  - **`localStorage`** — faqat tashrif buyuruvchi sozlamalari, Bloknot matni, shaxsiy mahalliy rasmlar, o‘qilgan bildirishnomalar ID lari, ommaviy loyihalar oflayn keshi va brauzer ichidagi ixtiyoriy qoralamalar (hech qachon admin kirish yoki umumiy baza uchun emas).

---

## Ish stoli ilovalari

- **Mening Loyihalarim** — 14 ta loyiha + jonli GitHub sinxronizatsiyasi, texnologiya filtrlari, kengaytirilgan oyna, skrinshot galereyasi, versiya tarixi, yuklab olishlar, bog‘liq loyihalar va ulashiladigan `?project=<id>` havolalari.
- **Mening Kompyuterim** — virtual disklar, nashr etilgan Shaxsiy Raqamli Arxiv va tizim ma’lumoti.
- **Web Explorer** — ochiq saytlar va xatcho‘plar uchun xavfsiz brauzer.
- **Rasmlarim** — fon rasmlari galereyasi va shaxsiy rasm yuklash.
- **Media Pleyer** — mahalliy audio ijro etish va retro tovushlar.
- **Terminal** — LIMA OS buyruqlar satri.
- **Boshqaruv Paneli** — mavzu, til, masshtab, shaffoflik, animatsiya, ovoz balandligi, vidjetlar va qoralama rejimi.
- **Men Haqimda** — Firestore (`config/profile`) va GitHub’dan olingan profil.
- **Ekran Sozlamalari**, **Bloknot**, **Kalkulyator**, **Tizim Ma’lumoti** va **Chiqindilar Qutisi**.

---

## Administrator Paneli (`/admin`)

14 ta bo‘lim: **Overview**, **Projects**, **GitHub**, **Analytics**, **Media Manager**, **Digital Archive**, **Notifications**, **Desktop Manager**, **Applications**, **Profile**, **Activity Logs**, **Backups**, **Security**, **Settings**.

- **GitHub sinxronizatsiya**: `https://github.com/kassiyaderoman-create` profilidan sahifalab (paginated) yuklash, 5 daqiqalik kesh, dublikatlardan himoya, metadata yangilanishini aniqlash, rate-limit boshqaruvi va sinxronizatsiya jurnali.
- **Zaxira nusxalar (Backups)**: JSON eksport/import (tiklashdan oldin ko‘rib chiqish bilan). *Eslatma: Firebase Storage fayllari JSON zaxiraga kiritilmaydi.*

---

## Muhit o‘zgaruvchilari (`.env.example`)

```env
GEMINI_API_KEY="MY_GEMINI_API_KEY"
APP_URL="MY_APP_URL"

VITE_FIREBASE_API_KEY=""
VITE_FIREBASE_AUTH_DOMAIN=""
VITE_FIREBASE_PROJECT_ID=""
VITE_FIREBASE_STORAGE_BUCKET=""
VITE_FIREBASE_MESSAGING_SENDER_ID=""
VITE_FIREBASE_APP_ID=""
VITE_FIREBASE_FIRESTORE_DATABASE_ID=""
```

---

## Lokal ishga tushirish, test va build

```bash
npm install
npm run dev       # Vite dev server (3000-port)
npm run test      # Unit testlar (tsx --test tests/*.test.ts)
npm run lint      # TypeScript tekshiruvi (tsc --noEmit)
npm run build     # Production build va PWA Service Worker (dist/)
npm run preview   # Tayyor dist/ ni lokal ko‘rish
```

---

## Firebase va Admin sozlash

1. `firebase-applet-config.json` mavjudligini tekshiring yoki `VITE_FIREBASE_*` o‘zgaruvchilarini sozlang.
2. **Firebase Console → Authentication → Sign-in method** bo‘limida **Google** kirishni yoqing.
3. **Authentication → Settings → Authorized domains** ro‘yxatiga `localhost` va Vercel domeningizni qo‘shing.
4. Firestore qoidalari va indekslarini joylashtiring:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes
   ```
5. Media Manager ishlashi uchun **Firebase Storage** ni yoqing va `storage.rules` ni joylashtiring:
   ```bash
   firebase deploy --only storage
   ```
6. `/admin` sahifasiga ruxsat berilgan egasi Google hisobi (`limalili098765@gmail.com`) bilan kiring.
7. **Overview** yoki **Projects** bo‘limidan 14 ta boshlang‘ich loyihani bir marta Firestore’ga ko‘chirish tugmasini bosing.

---

## Vercel’ga joylashtirish

1. Loyihani GitHub’ga yuklab, Vercel’ga ulang.
2. Kerakli `VITE_FIREBASE_*` o‘zgaruvchilarini Vercel Project Settings’ga qo‘shing.
3. `vercel.json` quyidagilarni avtomatik bajaradi:
   - `/`, `/admin`, `/admin/*` va `?project=<id>` manzillarini `index.html` ga yo‘naltiradi.
   - `robots.txt`, `sitemap.xml`, `sw.js`, `manifest.webmanifest`, `workbox-*.js`, `icon.svg`, `pwa-*.png`, `apple-touch-icon.png`, `og-image.jpg`, `assets/`, `src/assets/` va `api/` fayllarini rewrite qilmaydi.
   - `/admin` yo‘llariga `X-Robots-Tag: noindex, nofollow, noarchive` sarlavhasini qo‘shadi.
   - Xavfsizlik sarlavhalarini (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`) qo‘shadi.
4. Vercel domeningizni Firebase **Authorized domains** ro‘yxatiga qo‘shing.
5. Shaxsiy domeningiz bo‘lsa, `public/sitemap.xml` ichidagi `<loc>` manzilini yangilang.

---

## Muammolarni bartaraf etish

- **Admin kirishda "Unauthorized Account"**: `limalili098765@gmail.com` yoki `admins` kolleksiyasiga qo‘shilgan Google hisob bilan kirganingizni tekshiring.
- **Firestore indeks xatosi**: `firebase deploy --only firestore:indexes` buyrug‘ini bajaring va indekslar tayyor bo‘lishini kuting.
- **Media yuklash ishlamayapti**: Firebase Console’da **Storage** yoqilgani va `storage.rules` joylashtirilganini tekshiring.
- **GitHub rate limit**: Avtorizatsiyasiz API so‘rovlar soatiga 60 ta bilan cheklangan; 5 daqiqalik kesh takroriy so‘rovlarni kamaytiradi.

---

## Reliz nazorat ro‘yxati va ma’lum cheklovlar

- Hozircha loyihada `bun.lock` mavjud (`package-lock.json` yo‘q). Agar CI `npm ci` talab qilsa, lokal `npm install --package-lock-only` bajaring.
- `firestore.indexes.json` va `storage.rules` fayllari Firebase CLI orqali maqsadli loyihaga deploy qilinishi kerak.
- Ushbu muhitda Firebase Emulator Suite mavjud emasligi sababli emulator testlari bajarilmagan.
- Boshlang‘ich shablon paketlari (`@google/genai`, `dotenv`, `express`) moslik uchun `package.json` da saqlangan.
