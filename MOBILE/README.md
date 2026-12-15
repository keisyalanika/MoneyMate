# MoneyMate Mobile (Flutter)

Aplikasi mobile user MoneyMate. Terhubung ke backend produksi:

```
https://moneymate-be.vercel.app/api
```

## Status build saat ini

- APK release sudah bisa dibangun dan dipasang.
- **Google Sign-In**: dinonaktifkan pada build ini
  (`ENABLE_GOOGLE_SIGN_IN=false`).
- **Push notification (FCM)**: belum aktif (belum ada konfigurasi Firebase).
- Notifikasi lokal & polling notifikasi dari server tetap berjalan.
- **iOS**: belum dibangun; butuh macOS + Xcode/Apple Developer.

## Prasyarat

- Flutter 3.50+ (Dart 3.14+)
- JDK 17+ (mesin ini memakai JDK 25)
- Android SDK 36

## Build APK release

Konfigurasi build ada di `env/production.json` (tidak di-commit):

```json
{
  "API_BASE_URL": "https://moneymate-be.vercel.app/api",
  "ENABLE_GOOGLE_SIGN_IN": "false"
}
```

Build:

```bash
cd MOBILE
flutter build apk --release --dart-define-from-file=env/production.json
```

Output:

```
MOBILE/build/app/outputs/flutter-apk/app-release.apk
```

Verifikasi signature:

```bash
"C:/Android/Sdk/build-tools/36.0.0/apksigner.bat" verify --print-certs \
  build/app/outputs/flutter-apk/app-release.apk
```

## Keystore release

- File: `android/app/MoneyMate.jks`
- Alias: `MoneyMate`
- Kredensial: `android/key.properties`
- Catatan login admin: `android/ADMIN_CREDENTIALS.txt`

Ketiga file di atas **tidak boleh di-commit** (sudah masuk `.gitignore`).
Simpan backup keystore; tanpa file itu update APK tidak bisa menimpa versi lama.

SHA-1 keystore (untuk Google OAuth/Firebase):

```
7C:F7:1E:C4:B7:08:AD:6D:3F:E7:8F:1D:75:2E:82:29:54:69:FE:BA
```

## Mengaktifkan Google Sign-In nanti

1. Buat OAuth Client ID tipe **Android** di Google Cloud:
   - Package: `com.moneymate.moneymate_mobile`
   - SHA-1: lihat nilai di atas
2. Set `ENABLE_GOOGLE_SIGN_IN` menjadi `"true"` di `env/production.json`.
3. Rebuild APK.

## Mengaktifkan push notification (FCM) nanti

1. Buat Firebase project + Android app `com.moneymate.moneymate_mobile`
   (tambahkan SHA-1 di atas).
2. Tambahkan ke `env/production.json`:
   ```json
   {
     "FIREBASE_API_KEY": "...",
     "FIREBASE_APP_ID": "...",
     "FIREBASE_MESSAGING_SENDER_ID": "...",
     "FIREBASE_PROJECT_ID": "...",
     "FIREBASE_STORAGE_BUCKET": "..."
   }
   ```
3. Buat service account Firebase lalu isi `FIREBASE_SERVICE_ACCOUNT` di Vercel BE
   (JSON satu baris atau base64), kemudian redeploy BE.
4. Rebuild APK.

## iOS

Build iOS memerlukan macOS + Xcode. Tanpa Mac, gunakan CI macOS
(GitHub Actions/Codemagic). Untuk memasang di iPhone, diperlukan Apple ID
(minimal untuk uji 7 hari) atau Apple Developer Program untuk TestFlight/Ad Hoc.
