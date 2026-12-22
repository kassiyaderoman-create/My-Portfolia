# LIMA OS 2.0 — GitHub Auto Sync

Avtomatik sinxronlash uchun GitHub Actions workflow qo'shildi. Bu frontend yoki localStorage taymeri emas; LIMA OS sayti va brauzer yopilgan bo'lsa ham, sozlangan Actions job Firebase bilan ishlaydi.

## Nimalar sinxronlanadi?
- kassiyaderoman-create profilining public repositorylari (500 tagacha). Yangi fork/archived repo avtomatik import qilinmaydi.
- Yangi loyihalar odatda draft, admin Projects bo'limida Published qilish mumkin.
- GitHub repository ID, stars, language, yetishmayotgan website URL.
- Yangi draftda description, u bo'lmasa README mazmunining qisqa matnli qismi.
- Har bir repositoryning screenshots/ va docs/screenshots/ papkalaridagi bevosita JPG/PNG/WebP/GIF fayllari. 12 tagacha, har biri 10 MB gacha. Yangi rasm GitHub fayli SHA bilan URL cache-bust qilinadi. SVG va boshqa turlar import qilinmaydi.
- Qo'lda kiritilgan title, description, cover, status, mavjud website URL, visibility va rasmlar o'zgartirilmaydi. [GitHub] bilan belgilangan rasmlar avtomatik yangilanadi. Papka API'da topilmasa eski rasmlar saqlanadi.
- Soft-deleted loyihalar qayta tiklanmaydi; bir xil nom lekin bog'lanmagan loyiha bo'lsa o'tkazib yuboriladi. Bunday repositoryni admin panelidan bog'lash mumkin.
- Repo o'chirilishi yoki private qilinishi portfolio yozuvini avtomatik o'chirmaydi. Admin kerak bo'lsa unpublish qiladi.
- Butun repo o'qilmaydi, private repositorylar import qilinmaydi.

## 1. GitHub'ga joylang
Yakuniy arxivni yangi papkaga oching, mavjud LIMA OS repositoryga push qiling.
.github/workflows/github-auto-sync.yml fayli default branch'da bo'lishi kerak.

## 2. Firebase uchun alohida service account
Google Cloud Console -> IAM & Admin -> Service Accounts bo'limida mazkur Firebase projekti uchun maxsus sync service account yarating. Faqat Firestore uchun zarur ruxsat (masalan Cloud Datastore User) bering, Owner yoki Editor rolini bermang. Ushbu rol server tomondan data yozishga imkon beradi va Firebase client security rules'dan o'tmaydi; account/key'ni alohida ehtiyot qiling. Imkon bo'lsa IAM ruxsatlarini maqsadli named database bilan cheklang.
Service account'ning JSON key'ini xavfsiz joyda yuklab oling. Organization policy key yaratishga yo'l qo'ymasa, Workload Identity Federation kerak bo'ladi. Bu arxiv key-based workflow variantini beradi.
Kalitni chatga yubormang, git'ga commit qilmang, VITE_ env sifatida ishlatmang.

## 3. GitHub Actions secret
LIMA OS repository -> Settings -> Secrets and variables -> Actions -> New repository secret.
Name: FIREBASE_SYNC_CREDENTIALS
Secret: service account JSON'ining to'liq mazmuni.
Secret faqat Actions ichida ishlatiladi; frontendga qo'shilmaydi. Mavjud Firebase loyiha/database config fayli o'zgarmaydi.

## 4. Sync rejimi
Settings -> Secrets and variables -> Actions -> Variables -> New repository variable:
GITHUB_SYNC_MODE = approval (standart, yangi loyiha draft)
GITHUB_SYNC_MODE = automatic (yangi loyiha published)
GITHUB_SYNC_MODE = manual (jadval bo'yicha ishga tushish o'chiriladi, workflow_dispatch ishlashi mumkin)

## 5. Birinchi sinov
Actions -> LIMA OS GitHub Auto Sync -> Run workflow -> dry_run belgilangan bo'lsin.
Bu Firestore'dan o'qiydi, lekin hech narsa yozmaydi. Logni tekshiring.
Keyin dry_run ni o'chirib ishga tushiring. Admin -> GitHub -> sync history va Projects -> Drafts bo'limini tekshiring.
Reja har soatda 17-daqiqada ishlashga urinadi; GitHub kechiktirishi yoki faol bo'lmagan public repoda schedule'ni o'chirishi mumkin.
Admin paneldan qo'lda import qilish va GitHub metadata sync avvalgidek ishlaydi.

## Exclude
scripts/github-sync-exclude.json fayliga public repository nomi yoki ID'larini JSON array qilib kiritish mumkin, masalan ["test-repo", 12345678].
Permanent delete qilingan loyiha qayta import bo'lmasligi uchun nomi/ID'ni exclude ro'yxatiga kiriting.

## Testlar
Frontend: TypeScript, 14 unit test, production build muvaffaqiyatli.
Python: 8 offline unit test, syntactic check muvaffaqiyatli.
Real Actions workflow, Google Cloud IAM, live Firebase read/write va haqiqiy GitHub API joriy muhitda sinovdan o'tkazilmagan. Python Cloud dependency GitHub runner'da o'rnatilishi kerak.
Firebase security rules va oldingi auditdagi qolgan masalalar PATCH_UZ.md faylida.

Sync hali avtomatik faol emas: GitHub repositoryga push va secret konfiguratsiyasi kerak.
