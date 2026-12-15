# Deploy MoneyMate ke Vercel + Neon (PostgreSQL)

Dokumen ini adalah runbook deploy **Frontend (FE) + Backend (BE)** ke Vercel
dengan database **Neon PostgreSQL**. Data lama dari **MySQL lokal** dimigrasikan
sekali ke Neon.

> Ringkas: BE & FE masing-masing satu project Vercel. Database Neon dibuat dulu,
> skema di-`migrate deploy`, data lama diimpor dengan script, lalu deploy.

## Status deploy saat ini

- Neon project: **MoneyMate** (branch `production`, region `aws-ap-southeast-1`).
- Backend: <https://moneymate-be.vercel.app>
- Frontend: <https://moneymate-fe.vercel.app>
- Skema Neon sudah diterapkan dan data MySQL lokal sudah dimigrasikan.
- Deploy dilakukan via Vercel CLI. Integrasi GitHub otomatis **belum tersambung**
  (perlu install/izin Vercel GitHub App di dashboard project → Settings → Git).

---

## 0. Prasyarat

- Akun Vercel dan akun Neon.
- Node.js 20+ dan npm.
- MySQL lokal (`moneymate_db`) yang masih menyimpan data lama.
- Git: perubahan backend ke PostgreSQL harus ikut ter-commit ke branch yang
  dipakai Vercel.

---

## 1. Finalisasi backend PostgreSQL

Pastikan perubahan berikut ikut ter-commit (bukan hanya di working tree):

- `BE/prisma/schema.prisma` → `provider = "postgresql"`.
- `BE/src/config/prisma.ts` → `@prisma/adapter-pg` + dukungan SSL.
- `BE/src/repositories/BudgetRepository.ts` → fungsi `EXTRACT(...)`.
- `BE/package.json` + `package-lock.json` → `@prisma/adapter-pg`, `pg`, `mysql2`
  (mysql2 hanya untuk script migrasi data).
- Migration Postgres: `BE/prisma/migrations/20261204000000_init/` dan
  `BE/prisma/migrations/20261205000000_add_password_reset_otp/`.
- Hapus migration MySQL lama dari repo (riwayatnya tetap ada di git history).
- `BE/api/index.ts` + `BE/vercel.json`.
- `BE/.env.example` + `BE/src/AGENTS.md`.

Catatan: database lama (MySQL) tetap dipakai sebagai **sumber data** untuk
migrasi, bukan sebagai database aplikasi setelah deploy.

---

## 2. Buat project Neon

1. Buat project baru di https://console.neon.tech (region terdekat, mis. Singapore).
2. Salin connection string:
   - **Pooled** (`...-pooler...`) → dipakai runtime Vercel (`DATABASE_URL`).
   - **Direct** (tanpa `-pooler`) → dipakai migrate & impor data.
3. Pastikan string berisi `?sslmode=require` (Neon mewajibkan TLS).

---

## 3. Terapkan skema ke Neon

Dari folder `BE`, pakai **direct URL**:

```bash
cd BE
$env:DATABASE_URL="postgresql://...DIRECT.../moneymate?sslmode=require"   # PowerShell
npx prisma migrate deploy
npx prisma migrate status
```

PowerShell tidak memakai `$env` di bash; jika memakai Git Bash:

```bash
export DATABASE_URL="postgresql://...DIRECT.../moneymate?sslmode=require"
npx prisma migrate deploy
npx prisma migrate status
```

`migrate status` harus menampilkan semua migration sudah diterapkan dan tidak
ada drift.

---

## 4. Migrasi data MySQL lokal → Neon

Pastikan MySQL lokal berjalan, lalu backup dulu:

```bash
mysqldump -u root -p moneymate_db > backup_moneymate.sql
```

Jalankan script migrasi (dari folder `BE`):

```bash
$env:SOURCE_MYSQL_URL="mysql://root:@localhost:3306/moneymate_db"
$env:TARGET_DATABASE_URL="postgresql://...DIRECT.../moneymate?sslmode=require"
npx tsx scripts/migrate-mysql-to-neon.ts
```

Atau lewat npm script:

```bash
npm run db:migrate-mysql
```

Yang dilakukan script:

- Insert semua tabel dengan **ID asli**, mengikuti urutan foreign key.
- Konversi tipe: `0/1 → boolean`, `DATE → YYYY-MM-DD`, `JSON → jsonb`,
  `DECIMAL → string`, timestamp → UTC.
- Reset semua sequence `id` setelah impor.
- Menampilkan ringkasan jumlah baris sumber vs yang masuk (status `OK`/`CEK`).

Opsi berbahaya (hanya untuk DB tujuan kosong):

```bash
$env:FORCE_TRUNCATE="true"
```

Setelah migrasi, selaraskan saldo wallet dengan riwayat transaksi:

```bash
npm run db:reconcile
```

### 4.1 Seed admin (opsional)

Seed kategori bawaan dan admin awal. Password hanya dipakai bila admin belum ada:

```bash
$env:SEED_ADMIN_EMAIL="admin@moneymate.com"
$env:SEED_ADMIN_NAME="Admin MoneyMate"
$env:SEED_ADMIN_PASSWORD="<password-kuat>"
npm run prisma:seed
```

Rotasi/ubah password akun demo lama sebelum aplikasi dipublikasikan.

---

## 5. Deploy Backend ke Vercel

1. **Add New Project** → import repo → **Root Directory: `BE`**.
2. Framework preset: **Other** (Express terdeteksi otomatis).
3. Build Command: `npm run vercel-build` (sudah ada di `vercel.json`).
4. Isi Environment Variables (Production & Preview):

| Variable | Nilai |
|---|---|
| `DATABASE_URL` | connection string **pooled** Neon (`...-pooler...?sslmode=require`) |
| `DB_POOL_SIZE` | `5` (atau lebih kecil) |
| `DB_SSL` | `true` (opsional bila `sslmode=require` sudah ada) |
| `JWT_SECRET` | string acak panjang (**wajib**) |
| `NODE_ENV` | `production` |
| `CLIENT_ORIGIN` | URL FE Vercel, mis. `https://moneymate-admin.vercel.app` |
| `GEMINI_API_KEY` | API key Gemini |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` (sesuaikan dengan model yang tersedia) |
| `GEMINI_FALLBACK_MODEL` | `gemini-3.1-flash-lite` |
| `AI_MOCK` | `false` |
| `EMAIL_MOCK` | `false` |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` | konfigurasi SMTP |
| `SMTP_USER` / `SMTP_PASS` | kredensial SMTP |
| `GOOGLE_CLIENT_ID` | OAuth Web Client ID |
| `BLOB_READ_WRITE_TOKEN` | token Vercel Blob agar avatar persisten (opsional) |
| `FIREBASE_SERVICE_ACCOUNT` | JSON service account (opsional, untuk push) |

5. Deploy. Catat domain BE, mis. `https://moneymate-api.vercel.app`.
6. Smoke test:

```bash
curl https://moneymate-api.vercel.app/
curl -X POST https://moneymate-api.vercel.app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@moneymate.com","password":"..."}'
```

Jika health check 404, cek konfigurasi `rewrites` di `vercel.json` dan pastikan
`api/index.ts` terdeteksi sebagai Serverless Function di dashboard Vercel.

---

## 6. Deploy Frontend ke Vercel

1. **Add New Project** → import repo yang sama → **Root Directory: `FE`**.
2. Framework preset: **Next.js**.
3. Environment Variables:

| Variable | Nilai |
|---|---|
| `API_BASE_URL` | `https://moneymate-api.vercel.app/api` |
| `NEXT_PUBLIC_API_ORIGIN` | `https://moneymate-api.vercel.app` |

4. Deploy. Catat domain FE.
5. Kembali ke project BE → update `CLIENT_ORIGIN` agar sama dengan domain FE →
   redeploy BE.

Smoke test FE:

- Login admin berhasil.
- Dashboard memuat statistik.
- Users, Kategori, Notifikasi, Logs, Settings berfungsi.
- Upload/hapus avatar & ganti password.

---

## 7. Verifikasi end-to-end

- [ ] `GET /` BE → `{ status: "online" }`.
- [ ] Login admin via FE berhasil; cookie sesi tersimpan.
- [ ] Dashboard, users, kategori, logs, notifikasi tampil.
- [ ] Transaksi/wallet/budget/goal dari aplikasi mobile mengarah ke BE Vercel.
- [ ] Reset password (OTP) berhasil — sekarang OTP disimpan di database.
- [ ] Migrasi data: jumlah baris tiap tabel cocok; sequence tidak bentrok.
- [ ] `npm run db:reconcile` dijalankan.
- [ ] `JWT_SECRET` tidak kosong di Vercel.

---

## 8. Catatan & limitasi serverless

- **Upload avatar**: jika `BLOB_READ_WRITE_TOKEN` diisi, file disimpan permanen
  di Vercel Blob. Tanpa token, file ditulis ke `/tmp` dan hilang saat cold start.
- **Socket.io** tidak berjalan di serverless; aplikasi memakai fallback REST.
- **OTP** sudah dipindahkan ke tabel `password_reset_otps` agar tidak hilang
  antar invocation.
- **Koneksi DB**: gunakan pooled connection Neon untuk runtime; direct hanya
  untuk migrate/import. Jangan set pool besar di serverless.
- **Migration**: jangan mencampur migration MySQL lama dengan migration Postgres
  baru. Baseline yang dipakai sekarang adalah PostgreSQL.

---

## 9. Mobile (di luar Vercel)

Mobile tidak dideploy ke Vercel, tetapi build-nya diarahkan ke BE:

```bash
flutter build apk --release \
  --dart-define-from-file=env/production.json
```

Isi `MOBILE/env/production.json`:

```json
{
  "API_BASE_URL": "https://moneymate-be.vercel.app/api",
  "ENABLE_GOOGLE_SIGN_IN": "false"
}
```

- APK output: `MOBILE/build/app/outputs/flutter-apk/app-release.apk`
- Keystore: `MOBILE/android/app/MoneyMate.jks`, alias `MoneyMate`
  (kredensial di `android/key.properties`, tidak di-commit)
- Build saat ini menonaktifkan Google Sign-In dan FCM. Detail cara
  mengaktifkannya ada di `MOBILE/README.md`.
- iOS memerlukan macOS + Xcode/Apple Developer; belum dibangun.
