# LIMA OS — build tuzatish nusxasi

Asl arxiv saqlangan. Bu nusxada root esbuild 0.25 bog'liqligi olib tashlandi (Vite 8 bilan ziddiyat), npm lockfile yaratildi va test skripti Node orqali ishlatiladigan tsx loaderga o'zgartirildi.

Node 24.24.0 / npm 11.21.3 bilan: npm install, TypeScript tekshiruvi, 11 unit test va Vite production build muvaffaqiyatli bajarildi. Asl npm ci lockfile yo'qligi sababli ishlamagan.

## Mahalliy ishga tushirish
npm ci
npm run dev
npm run test
npm run lint
npm run build

## Production oldidan majburiy
- Firebase Auth egasi va ruxsatlarining to'g'riligini tekshiring.
- firebase.json konfiguratsiyasini qo'shib, qoidalar va indekslarni maqsadli Firebase loyihasiga sozlang.
- Storage fayllarini private/public qilib ajrating, download tokenlarini nazorat qiling. Hozirgi qoidalar bir nechta papkalarni ommaviy qiladi.
- Firestore muvaffaqiyatli bo'sh natija qaytarganda curated ma'lumotlar qayta paydo bo'lishini tuzating; xato va bo'sh natijani ajrating.
- Analytics yozuvlarini server tomonidan rate-limit bilan himoyalang.
- Firebase emulator, haqiqiy login, media yuklash, mobil UI va Vercel deploy sinovlari ushbu auditda o'tkazilmagan.
- Release hali RC. Bu xavfsizlik bo'yicha yakuniy tuzatilgan release emas.
