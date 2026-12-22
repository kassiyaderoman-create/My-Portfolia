# LIMA OS 2.0 — audited patch
2026-12-22

Asl AI Studio ZIP arxivi o'zgartirilmagan. Bu alohida nusxa.

## O'zgarishlar
- Npm: Vite 8 bilan ziddiyatli root esbuild 0.25 olib tashlandi; npm package-lock.json yaratildi; eski bun.lock o'rniga npm ishlatiladi.
- Test skripti Node/tsx loader bilan moslandi; clean Windows terminalida ham ishlaydi.
- Firestore: snapshot metadata bo'yicha cache va server javobi ajratildi; bo'sh cache ro'yxati saqlanadi, sozlangan bazada avvalgi seed kontent qayta ko'rsatilmaydi. Offline oldin ommaviy bo'lgan kontentning kesh nusxasi mavjud bo'lishi mumkin.
- Private media: yangi private yuklamalar uchun dastur shareable download URL saqlamaydi; administrator SDK getBlob orqali yuklab oladi. Storage qoidalarida qabul qilinadigan papkalar chegaralandi, SVG yuklash bloklandi. Qoidalar serverga hali deploy qilinmagan.
- Eski private download tokenlari bo'lsa, ularni Firebase Console orqali bekor qilish kerak. Firebase yaratadigan tokenlar yoki tashqarida tarqatilgan URLlar avtomatik yo'qolmaydi.
- Public papkalarga faqat ommaviy media joylang. Private faylni ommaviy havola sifatida ishlatmang.
- Private getBlob ishlashi uchun bucket CORS konfiguratsiyasi kerak bo'lishi mumkin.
- Firebase loyiha konfiguratsiyasi va Firestore ma'lumotlari o'zgartirilmadi.
- AI Studio ichki generatsiya loglari yakuniy arxivga kiritilmadi.

## Test natijalari
Node v24.24.0, npm v11.21.3:
- npm ci: PASS
- npm run lint: PASS
- npm run test: 14/14 PASS
- npm run build: PASS (asosiy JS chunk 500 kB dan oshgani haqida ogohlantirish)
- PWA build: PASS

## Ishga tushirish
1. ZIP arxivini yangi papkaga oching.
2. Shu papkada npm ci va npm run dev bajaring.
3. http://localhost:3000/admin orqali avvalgi Google hisobingiz bilan kiring.
4. Avvalgi ma'lumotlarni qaytadan import qilmang, ular bir xil Firebase loyihasida saqlanadi.

## Hal qilinmagan va test qilinmagan
- Real Firebase Auth, Firestore, Storage, CORS va security rules jonli testlari o'tkazilmadi.
- Analytics client dedup bor, ammo server darajasidagi rate-limit hali mavjud emas.
- Administrator registry qoidalari va Firebase deployed rules alohida tekshirilishi kerak.
- Mobil UI va real browser interaktiv sinovlari o'tkazilmadi.
- Vercel'dagi domenni Firebase Authentication authorized domains bo'limiga qo'shish kerak.
- Production deploy yoki Firebase rules deployment qilinmagan.
- Ishlatilmayotgan ikki reference rasm ham tarqatiladigan nusxadan chiqarildi.
