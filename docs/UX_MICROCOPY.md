# UX Microcopy Strategy — MoneyMate Web Admin

Dokumen ini mendefinisikan strategi, standar, dan rekomendasi copy untuk seluruh screen
website admin MoneyMate (Next.js App Router, `FE/src/app`). Cakupan: Login, Dashboard,
Users, Kategori, Notifikasi, Logs, Settings, dan Error/404, plus pola microcopy lintas-screen.

> Status: dokumentasi rekomendasi. Belum ada perubahan kode UI.

---

## 1. Prinsip & Tone of Voice

### 1.1 Karakter suara
- **Hangat & menenangkan** — selaras dengan hero login "Kelola ekosistem keuangan mahasiswa dengan tenang."
- **Ringkas** — satu ide per kalimat, maksimal 2 baris untuk helper text.
- **Jelas & manusiawi** — hindari istilah teknis/backend (`backend`, `API`, `ACTIVATE_USER`, `mutation`).
- **Konsisten** — satu istilah per konsep, satu pola untuk setiap jenis pesan.

### 1.2 Formula copy

| Jenis | Formula | Contoh |
|---|---|---|
| Error | **Apa yang terjadi + kenapa + apa yang bisa dilakukan** | "Kata sandi salah. Periksa kembali lalu coba lagi." |
| Success | **Apa yang berubah + langkah berikutnya (opsional)** | "Pengguna berhasil dinonaktifkan. Ia tidak bisa masuk sampai diaktifkan kembali." |
| Empty state | **Kondisi + alasan (opsional) + CTA** | "Belum ada kategori. Tambahkan kategori pertama Anda." |
| Confirmation | **Aksi + akibat + tombol spesifik** | "Hapus kategori Makanan? Riwayat transaksi tetap tersimpan, tapi kategori tidak bisa dipakai lagi." |
| Loading | **Progres singkat, kata kerja aktif** | "Menyimpan...", "Mengirim..." |
| Helper | **Aturan/tujuan, bukan instruksi teknis** | "Minimal 6 karakter, gunakan huruf dan angka." |

### 1.3 Aturan penulisan
- Gunakan **"Anda"** untuk admin; **"pengguna"** untuk mahasiswa.
- Gunakan **huruf kapital di awal kalimat**, tanpa ALL CAPS (kecuali label tabel).
- Akhiri pesan status dengan titik; label tombol **tanpa** titik.
- Angka: format `id-ID` (`1.234`, `Rp`), tanggal panjang (`Rabu, 2 Desember 2026`).
- Hindari "Error", "Gagal sistem", "Unknown"; sebutkan aksi yang gagal secara spesifik.
- Tombol destruktif memakai kata kerja eksplisit: **"Hapus", "Nonaktifkan", "Kirim sekarang"** — bukan "OK"/"Ya".

### 1.4 Glosarium (standar istilah)

| Jangan | Gunakan |
|---|---|
| User / Users | Pengguna |
| Logs | Audit Log |
| Settings | Pengaturan |
| Dashboard | Dashboard (dipertahankan, sudah umum) |
| Delete | Hapus |
| Activate/Deactivate | Aktifkan / Nonaktifkan |
| Save | Simpan |
| Send | Kirim |

---

## 2. Inventaris Screen

| # | Screen | Path | Fokus microcopy | Prioritas |
|---|---|---|---|---|
| 1 | Login | `(auth)/login/page.tsx` | Orientasi, kepercayaan, error autentikasi | P1 |
| 2 | Dashboard | `(admin)/dashboard/page.tsx` | Konteks metrik, zero/error state chart | P2 |
| 3 | Users | `(admin)/users/page.tsx` | Aksi berisiko, form, empty state | P1 |
| 4 | Kategori | `(admin)/kategori/page.tsx` | Input icon, aksi hapus, format pemakaian | P1 |
| 5 | Notifikasi | `(admin)/notifikasi/page.tsx` | Kirim irreversible, counter, preview penerima | P1 |
| 6 | Logs | `(admin)/logs/page.tsx` | Keterbacaan action, export feedback | P2 |
| 7 | Settings | `(admin)/settings/page.tsx` | Guidance password, inline feedback | P2 |
| 8 | Error/404 | `error.tsx` | Recovery tanpa istilah teknis | P1 |

Prioritas: **P1** = risiko kebingungan/kerusakan data; **P2** = konsistensi & kejelasan; **P3** = polish.

---

## 3. Copy per Screen

### 3.1 Login — `FE/src/app/(auth)/login/page.tsx`

**Tujuan:** meyakinkan admin bahwa ini portal resmi, memandu input, dan memberi error yang actionable.

| Elemen | Kondisi saat ini (file:line) | Rekomendasi |
|---|---|---|
| Judul form | "Masuk sebagai Admin" (`:98`) | Pertahankan |
| Deskripsi | "Gunakan akun administrator untuk mengelola pengguna dan kategori MoneyMate." (`:99`) | Pertahankan, bisa disingkat: "Masuk dengan akun administrator kampus Anda." |
| Label email | "Email" (`:105`) | "Email kampus" |
| Placeholder email | "admin@moneymate.com" (`:114`) | Pertahankan |
| Label sandi | "Kata sandi" (`:126`) | Pertahankan |
| Link lupa sandi | **Tidak ada** | Tambah: "Lupa kata sandi? Hubungi tim IT kampus." |
| "Ingat saya" | Checkbox tanpa fungsi (`:154-159`) | **Hapus** atau implementasikan; jangan tampilkan kontrol yang tidak berfungsi |
| Error validasi | "Email tidak valid", "Kata sandi minimal 6 karakter" (`validators/index.ts:4-5`) | Pertahankan |
| Error login | "Login gagal. Periksa email dan kata sandi." (`:37`) | "Email atau kata sandi salah. Periksa kembali lalu coba lagi." |
| Error koneksi | "Tidak dapat terhubung ke server." (`:45`) | "Tidak dapat terhubung. Periksa koneksi internet Anda lalu coba lagi." |
| Loading | "Memproses..." (`:168`) | "Memeriksa akun..." (lebih spesifik) |
| Footer bantuan | "Butuh bantuan? Hubungi tim IT kampus." (`:178`) | Pertahankan |

**Catatan UX:** hindari mengungkap apakah email atau sandi yang salah (keamanan) — gunakan pesan gabungan seperti di atas.

---

### 3.2 Dashboard — `FE/src/app/(admin)/dashboard/page.tsx`

**Tujuan:** memberi konteks pada angka agar tidak disalahartikan.

| Elemen | Kondisi saat ini (file:line) | Rekomendasi |
|---|---|---|
| Sapaan | "Selamat datang, Admin" (`:49`) | Gunakan nama: "Selamat datang, {nama}." |
| Subjudul | "Berikut ringkasan pengguna MoneyMate hari ini." (`:50`) | "Ringkasan pengguna MoneyMate per hari ini." |
| Catatan stat | "Seluruh akun terdaftar" (`:73`) | Pertahankan |
| Catatan aktif | "{n}% dari total pengguna" (`:80`) | Pertahankan |
| Label pertumbuhan | Badge "{+/-}%" tanpa konteks (`:141-145`) | Tambah tooltip: "Dibandingkan awal periode" |
| Error chart | "Gagal memuat persebaran kategori. Coba muat ulang halaman." (`:126`) | "Persebaran kategori tidak dapat dimuat. Periksa koneksi lalu muat ulang." |
| Error growth | "Gagal memuat pertumbuhan pengguna..." (`:152`) | "Data pertumbuhan tidak dapat dimuat. Coba muat ulang halaman." |
| Empty distribution | `DonutChart` tanpa zero-state | "Belum ada pemakaian kategori dalam 30 hari terakhir." |
| Empty latest | Tabel kosong tanpa pesan | "Belum ada pengguna baru." |
| Aksi tabel | "Lihat semua" (`:177`) | Pertahankan |

**Catatan UX:** saat `growthPercent` = 0 karena data kurang dari 2 titik, jangan tampilkan "+0%"; sembunyikan badge atau tampilkan "Data belum cukup".

---

### 3.3 Users — `FE/src/app/(admin)/users/page.tsx`

**Tujuan:** mencegah salah hapus/nonaktif dan memandu pengisian akun.

| Elemen | Kondisi saat ini (file:line) | Rekomendasi |
|---|---|---|
| Judul halaman | "Daftar Pengguna" (`:132`) | Pertahankan |
| Subjudul | "{n} akun ditampilkan · filter {status}" (`:133`) | "Menampilkan {n} akun" + chip filter terpisah |
| Tombol tambah | "Tambah User" (`:138`) | "Tambah Pengguna" (konsisten glosarium, `:144`) |
| Dialog title | "Tambah Pengguna" (`:144`) | Pertahankan |
| Label nama | "Nama lengkap" (`:150`) | Pertahankan |
| Placeholder nama | "Nama lengkap pengguna" (`:151`) | "Contoh: Budi Santoso" |
| Helper email | — | "Gunakan email aktif pengguna." |
| Placeholder telepon | "0812-3456-7890" (`:167`) | Pertahankan, tambah helper: "Opsional, format 08xx." |
| Label sandi | "Kata sandi awal" (`:171`) | Pertahankan |
| Placeholder sandi | "Minimal 6 karakter" (`:172`) | Pindah ke helper text; placeholder "••••••••" |
| Empty state | "Tidak ada pengguna yang cocok." (`:228`) | "Tidak ada pengguna yang cocok dengan pencarian. Coba kata kunci atau filter lain." + tombol "Reset filter" |
| Cari | "Cari nama atau email pengguna..." (`:227`) | Pertahankan |
| Aksi toggle | Ikon `UserCheck`, aria "Ubah status pengguna" (`:86`) | Tambah tooltip dinamis: "Nonaktifkan pengguna" / "Aktifkan pengguna" |
| Aksi hapus | Ikon `Trash2`, tanpa konfirmasi (`:252`) | **Confirmation dialog** (lihat §4.3) |
| Toast tambah | "Pengguna {nama} berhasil ditambahkan" (`useUsers.ts`) | Pertahankan, tambah langkah: "...dan dapat masuk dengan kata sandi awal." |
| Toast status | "Status pengguna diubah menjadi Aktif/Nonaktif" | "Pengguna berhasil diaktifkan/dinonaktifkan." |
| Toast hapus | "Pengguna berhasil dihapus" | "Pengguna dihapus. Tindakan ini tidak dapat dibatalkan." |
| Error backend | `error.message` mentah → toast | Ganti fallback: "Gagal menyimpan pengguna. Coba lagi." |

---

### 3.4 Kategori — `FE/src/app/(admin)/kategori/page.tsx`

**Tujuan:** membuat input icon ramah (bukan kode) dan melindungi dari hapus tak sengaja.

| Elemen | Kondisi saat ini (file:line) | Rekomendasi |
|---|---|---|
| Judul | "Kelola Kategori" (`:168`) | Pertahankan |
| Subjudul | "{n} kategori ditampilkan · {tipe}" (`:169`) | Pertahankan |
| Tombol/dialog | "Tambah Kategori" (`:174`, `:181`) | Pertahankan |
| Label nama | "Nama kategori" (`:186`) | Pertahankan |
| Placeholder nama | "Contoh: Makanan & Minuman" (`:187`) | Pertahankan |
| Helper nama | — | "Nama yang tampil di aplikasi pengguna." |
| Label icon | "Icon (opsional)" (`:213`) | "Ikon (opsional)" |
| Placeholder icon | "utensils, bus, wallet..." (`:214`) — teknis | Ganti dengan **icon picker** atau helper: "Pilih ikon yang mewakili kategori." |
| Helper icon | — | "Kosongkan untuk memakai ikon default." |
| Kolom pemakaian | "{n}x" (`:89`) | "Dipakai {n} kali" atau tooltip penjelas |
| Empty state | "Belum ada kategori pada filter ini." (`:259`) | "Belum ada kategori untuk filter ini." + CTA "Tambah Kategori" |
| Aksi hapus | Langsung `mutate` tanpa konfirmasi (`:262`) | **Confirmation dialog** (§4.3) |
| Toast simpan | Belum ada (hanya menutup dialog) | "Kategori berhasil ditambahkan." / "Perubahan kategori disimpan." |
| Toast hapus | Belum ada | "Kategori dihapus. Riwayat transaksi tetap tersimpan." |

---

### 3.5 Notifikasi — `FE/src/app/(admin)/notifikasi/page.tsx`

**Tujuan:** karena pengiriman tidak bisa dibatalkan, copy harus mencegah salah kirim.

| Elemen | Kondisi saat ini (file:line) | Rekomendasi |
|---|---|---|
| Judul | "Notifikasi Pengguna" (`:118`) | Pertahankan |
| Subjudul | "Kirim pengumuman dan pengingat ke aplikasi mobile pengguna" (`:119`) | Pertahankan |
| Tombol/dialog | "Kirim Notifikasi" (`:124`, `:131`) | Pertahankan |
| Label penerima | "Penerima" (`:136`) | Pertahankan |
| Opsi audience | "Pengguna baru (30 hari)" (`:148`) vs filter tipe lain | Samakan format: "Pengguna baru · 30 hari terakhir" |
| Label judul | "Judul" (`:156`) | "Judul notifikasi" |
| Placeholder judul | "Contoh: Pemeliharaan Sistem" (`:157`) | Pertahankan |
| Helper judul | — | "Maksimal 60 karakter." + counter `{n}/60` |
| Label pesan | "Pesan" (`:164`) | Pertahankan |
| Placeholder pesan | "Tulis pesan untuk pengguna..." (`:165`) | "Tulis pesan singkat yang jelas untuk pengguna." |
| Helper pesan | — | "Maksimal 200 karakter." + counter `{n}/200` |
| Label tipe | "Tipe Notifikasi" (`:172`) | "Jenis notifikasi" (konsisten dengan kolom "Jenis") |
| Preview penerima | — | Tambah: "Akan dikirim ke ±{n} pengguna." |
| Konfirmasi kirim | Langsung kirim (`:109-113`) | **Confirmation dialog**: "Kirim notifikasi ke {audience}? Notifikasi yang sudah terkirim tidak dapat ditarik kembali." |
| Loading | "Mengirim..." (`:208`) | Pertahankan |
| Empty state | "Belum ada notifikasi." (`:225`) | "Belum ada notifikasi terkirim." + CTA "Kirim Notifikasi" |
| Tombol hapus | Ikon tanpa konfirmasi (`:226`) | Confirmation: "Hapus notifikasi ini dari riwayat?" |
| Toast kirim | Belum ada | "Notifikasi terkirim ke {audience}." |
| Toast hapus | Belum ada | "Notifikasi dihapus dari riwayat." |

---

### 3.6 Logs — `FE/src/app/(admin)/logs/page.tsx`

**Tujuan:** admin non-teknis harus memahami setiap baris log.

| Elemen | Kondisi saat ini (file:line) | Rekomendasi |
|---|---|---|
| Judul | "Audit Logs" (`:95`) | "Audit Log" |
| Subjudul | "Riwayat aktivitas administrator di portal" (`:96`) | Pertahankan |
| Tombol export | "Export CSV" (`:105`) | "Ekspor CSV" |
| Feedback export | Tidak ada (`:77-90`) | Toast: "{n} baris log berhasil diekspor." |
| Cari | "Cari deskripsi aktivitas..." (`:117`) | Pertahankan |
| Filter | "Semua aksi" (`:130`) | Pertahankan |
| Empty state | "Tidak ada aktivitas yang cocok." (`:118`) | "Tidak ada aktivitas yang cocok. Coba kata kunci atau filter lain." |
| Nilai aksi | Raw code `ACTIVATE_USER` dll (`:20-32`, `:52`) | **Terjemahkan ke bahasa manusia** (lihat tabel mapping) |

**Mapping action code → label:**

| Code | Label tampil |
|---|---|
| `ACTIVATE_USER` | Mengaktifkan pengguna |
| `DEACTIVATE_USER` | Menonaktifkan pengguna |
| `DELETE_USER` | Menghapus pengguna |
| `CREATE_USER` | Menambah pengguna |
| `CREATE_CATEGORY` | Menambah kategori |
| `UPDATE_CATEGORY` | Mengubah kategori |
| `DELETE_CATEGORY` | Menghapus kategori |
| `SEND_NOTIFICATION` | Mengirim notifikasi |
| `DELETE_NOTIFICATION` | Menghapus notifikasi |
| `UPDATE_SETTINGS` | Mengubah pengaturan |
| `LOGIN` | Masuk ke portal |

Gunakan mapping di layer tampilan; tetap simpan kode asli untuk data/export.

---

### 3.7 Settings — `FE/src/app/(admin)/settings/page.tsx`

**Tujuan:** memandu perubahan profil/keamanan dan memberi umpan balik jelas.

| Elemen | Kondisi saat ini (file:line) | Rekomendasi |
|---|---|---|
| Judul profil | "Profil Administrator" (`:158`) | Pertahankan |
| Subjudul profil | "Informasi ini tampil pada log aktivitas." (`:159`) | Pertahankan |
| Tombol foto | "Ubah foto" (`:186`) | Pertahankan |
| Helper foto | "JPG, PNG, atau WEBP, maksimal 5 MB." (`:188`) | Pertahankan |
| Label nama | "Nama lengkap" (`:199`) | Pertahankan |
| Helper email | "Email akun tidak dapat diubah dari halaman ini." (`:209`) | Pertahankan |
| Helper telepon | — | "Opsional, format 08xx." |
| Tombol simpan | "Simpan Perubahan" (`:223`) | Pertahankan |
| Toast profil | "Profil berhasil diperbarui" (`:89`) | "Profil diperbarui. Perubahan tampil di log aktivitas." |
| Judul keamanan | "Keamanan Akun" (`:235`) | Pertahankan |
| Subjudul keamanan | "Ganti kata sandi administrator." (`:236`) | Pertahankan |
| Placeholder sandi baru | "Minimal 6 karakter" (`:241`) | Pindah ke helper: "Minimal 6 karakter, gunakan kombinasi huruf dan angka." |
| Helper konfirmasi | — | "Masukkan ulang kata sandi baru untuk memastikan tidak ada salah ketik." |
| Toast sandi | "Kata sandi berhasil diperbarui" (`:98`) | "Kata sandi diperbarui. Gunakan kata sandi baru pada login berikutnya." |
| Error load profil | `toast(error.message)` (`:65`) | "Profil tidak dapat dimuat. Muat ulang halaman." |

---

### 3.8 Error & 404 — `FE/src/app/error.tsx` (+ `not-found.tsx` jika ditambahkan)

| Elemen | Kondisi saat ini (file:line) | Rekomendasi |
|---|---|---|
| Judul | "Terjadi kesalahan" (`:18`) | "Halaman tidak dapat dimuat" |
| Deskripsi | "Halaman gagal dimuat. Silakan coba lagi. Jika masalah berlanjut, pastikan backend aktif lalu muat ulang." (`:19-21`) | "Ada masalah saat memuat halaman ini. Coba lagi; jika masih gagal, hubungi tim IT kampus." |
| Tombol utama | "Coba lagi" (`:28`) | Pertahankan |
| Tombol sekunder | — | Tambah "Kembali ke Dashboard" (link `/dashboard`) |

**Catatan:** jangan menyebut `backend`/`server` ke pengguna akhir. Pesan teknis detail cukup di `console.error` (`:13`) untuk developer.

**404:** buat `app/not-found.tsx` dengan copy: "Halaman tidak ditemukan" + "Halaman yang Anda cari mungkin sudah dipindahkan." + tombol "Kembali ke Dashboard".

---

## 4. Pola Microcopy Lintas-Screen

### 4.1 Pesan validasi — `FE/src/lib/validators/index.ts`
Standar: sebut aturan + cara memenuhi.

| Field | Saat ini | Rekomendasi |
|---|---|---|
| Email | "Email tidak valid" | "Masukkan email yang valid, contoh: nama@kampus.ac.id" |
| Sandi (login) | "Kata sandi minimal 6 karakter" | Pertahankan |
| Nama | "Nama minimal 3 karakter" | "Nama minimal 3 karakter." |
| Telepon | "Nomor telepon minimal 9 digit" | "Nomor telepon minimal 9 digit, contoh: 081234567890." |
| Judul notifikasi | "Judul minimal 3 karakter" | "Judul minimal 3 karakter dan maksimal 60 karakter." |
| Pesan notifikasi | "Pesan minimal 10 karakter" | "Pesan minimal 10 karakter dan maksimal 200 karakter." |
| Konfirmasi sandi | "Konfirmasi kata sandi tidak sama" | "Kata sandi belum sama. Periksa ulang konfirmasi Anda." |

### 4.2 Toast — `FE/src/components/shared/Toaster.tsx`
- Jangan tampilkan `error.message` mentah dari backend; buat helper pemetaan pesan.
- Fallback umum: "Terjadi kendala. Coba lagi." / "Perubahan gagal disimpan. Coba lagi."
- Durasi & urutan: success 3 dtk, error 5 dtk (beri waktu membaca), maksimal 3 toast.
- Setiap toast harus **spesifik**: sebut objek dan hasilnya.

### 4.3 Confirmation dialog (baru, reusable)
Buat komponen `ConfirmDialog` (mis. `components/shared/ConfirmDialog.tsx`) dengan props
`title`, `description`, `confirmLabel`, `tone` (`danger`/`default`), `onConfirm`.

Contoh copy:
- **Hapus pengguna:** judul "Hapus pengguna ini?" · deskripsi "Akun {nama} akan dihapus permanen dan tidak dapat dipulihkan." · tombol "Hapus pengguna"
- **Nonaktifkan pengguna:** judul "Nonaktifkan pengguna?" · deskripsi "{nama} tidak akan bisa masuk sampai diaktifkan kembali." · tombol "Nonaktifkan"
- **Hapus kategori:** judul "Hapus kategori?" · deskripsi "Kategori {nama} tidak bisa dipakai lagi. Riwayat transaksi tetap tersimpan." · tombol "Hapus kategori"
- **Kirim notifikasi:** judul "Kirim notifikasi sekarang?" · deskripsi "Notifikasi akan dikirim ke {audience} dan tidak dapat ditarik kembali." · tombol "Kirim sekarang"

### 4.4 Empty & loading state — `FE/src/components/tables/DataTable.tsx`
- Empty state: **judul + penjelasan + CTA** (bukan hanya satu kalimat). Saat pencarian aktif, tawarkan "Reset filter".
- Loading: pertahankan skeleton; tambahkan teks aksesibel `aria-live` "Memuat data...".
- Paginasi: "Menampilkan {from}–{to} dari {total} data" (`:184`) sudah baik — pertahankan.

### 4.5 Navigasi & label — `Sidebar.tsx`, `Topbar.tsx`
Samakan bahasa (glosarium):

| Saat ini | Rekomendasi |
|---|---|
| Dashboard | Dashboard |
| Users | Pengguna |
| Kategori | Kategori |
| Notifikasi | Notifikasi |
| Logs | Audit Log |
| Settings | Pengaturan |
| "Admin Console" (`Sidebar.tsx:70`) | "Konsol Admin" |
| "MENU UTAMA" (`:84`) | Pertahankan |
| "Keluar" (`:116`) | Pertahankan |
| Topbar subtitle "Ringkasan aktivitas pengguna MoneyMate" | Pertahankan |

### 4.6 Format data — `FE/src/lib/format.ts`
- Angka ribuan `id-ID`, prefix `Rp` untuk nominal.
- Tanggal panjang konsisten (`Intl.DateTimeFormat("id-ID")`), hindari campuran `YYYY-MM-DD` di UI (kecuali nama file export).
- Status badge menampilkan label Indonesia lengkap (`Aktif`, `Nonaktif`, `Pemasukan`, `Pengeluaran`), bukan kode.

---

## 5. Tabel Copy Sebelum → Sesudah (ringkas)

| Lokasi | Sebelum | Sesudah |
|---|---|---|
| Login error | "Login gagal. Periksa email dan kata sandi." | "Email atau kata sandi salah. Periksa kembali lalu coba lagi." |
| Login koneksi | "Tidak dapat terhubung ke server." | "Tidak dapat terhubung. Periksa koneksi internet Anda lalu coba lagi." |
| Users tombol | "Tambah User" | "Tambah Pengguna" |
| Users hapus | Langsung hapus | "Hapus pengguna ini? Akun {nama} akan dihapus permanen." |
| Users toast hapus | "Pengguna berhasil dihapus" | "Pengguna dihapus. Tindakan ini tidak dapat dibatalkan." |
| Kategori icon | "utensils, bus, wallet..." | "Pilih ikon yang mewakili kategori." |
| Notifikasi kirim | Langsung kirim | "Kirim notifikasi sekarang? Notifikasi tidak dapat ditarik kembali." |
| Logs tombol | "Export CSV" | "Ekspor CSV" |
| Logs aksi | "ACTIVATE_USER" | "Mengaktifkan pengguna" |
| Settings sandi | placeholder "Minimal 6 karakter" | helper "Minimal 6 karakter, gunakan kombinasi huruf dan angka." |
| Error page | "pastikan backend aktif" | "Jika masih gagal, hubungi tim IT kampus." |
| Sidebar | Users / Logs / Settings | Pengguna / Audit Log / Pengaturan |

---

## 6. Prioritas & Checklist Implementasi

### P1 — Risiko tinggi (kerusakan data / irreversible)
- [ ] Buat `ConfirmDialog` reusable (§4.3).
- [ ] Pasang konfirmasi pada hapus pengguna, nonaktifkan pengguna, hapus kategori, hapus notifikasi, kirim notifikasi.
- [ ] Ganti copy error login & error page agar tanpa istilah backend.
- [ ] Tambah counter + preview penerima pada form notifikasi.

### P2 — Konsistensi & kejelasan
- [ ] Seragamkan label navigasi (glosarium §4.5) dan judul halaman (`Topbar.tsx`).
- [ ] Terjemahkan action code di Logs (§3.6).
- [ ] Tambah helper text pada field yang punya aturan implisit (telepon, sandi, nama).
- [ ] Standarkan pesan validasi (§4.1) dan fallback toast (§4.2).
- [ ] Tambah feedback toast untuk export CSV, tambah/ubah/hapus kategori, kirim/hapus notifikasi.

### P3 — Polish
- [ ] Empty state dengan CTA + reset filter (§4.4).
- [ ] Zero-state chart Dashboard.
- [ ] Tooltip status toggle & definisi metrik.
- [ ] Hapus/implementasikan "Ingat saya" di login.
- [ ] Tambah `app/not-found.tsx`.

### Kriteria kualitas microcopy
1. Bisa dipahami admin non-teknis tanpa penjelasan tambahan.
2. Setiap error menyebut langkah lanjutan.
3. Setiap aksi destruktif punya konfirmasi + akibat jelas.
4. Tidak ada istilah/kode teknis yang bocor ke UI.
5. Istilah konsisten di seluruh screen (lihat glosarium).

---

## 7. Referensi File

| Area | File |
|---|---|
| Login | `FE/src/app/(auth)/login/page.tsx` |
| Dashboard | `FE/src/app/(admin)/dashboard/page.tsx` |
| Users | `FE/src/app/(admin)/users/page.tsx` |
| Kategori | `FE/src/app/(admin)/kategori/page.tsx` |
| Notifikasi | `FE/src/app/(admin)/notifikasi/page.tsx` |
| Logs | `FE/src/app/(admin)/logs/page.tsx` |
| Settings | `FE/src/app/(admin)/settings/page.tsx` |
| Error | `FE/src/app/error.tsx` |
| Navigasi | `FE/src/components/layout/Sidebar.tsx`, `Topbar.tsx` |
| Tabel | `FE/src/components/tables/DataTable.tsx` |
| Toast | `FE/src/components/shared/Toaster.tsx` |
| Validasi | `FE/src/lib/validators/index.ts` |
| Format | `FE/src/lib/format.ts` |
