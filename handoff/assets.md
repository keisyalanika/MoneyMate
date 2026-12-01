# Daftar Aset Gambar dan Ikon (Flutter `MOBILE/`)

Dokumen ini mencatat seluruh aset gambar dan ikon yang benar-benar ada di proyek Flutter `MOBILE/` beserta lokasinya. Item yang tidak tersedia atau tidak memiliki referensi di kode ditandai **`tidak ditemukan`**.

---

## 1. Aset Gambar Bundled (`MOBILE/assets/`)

Deklarasi di `MOBILE/pubspec.yaml:68-69`:
```yaml
  assets:
    - assets/
```

| Nama File | Lokasi File | Referensi di Kode / Konfigurasi | Keterangan |
|---|---|---|---|
| `logo_moneymate.png` | `MOBILE/assets/logo_moneymate.png` | `MOBILE/lib/screens/splash_screen.dart:91` (`Image.asset`), `MOBILE/pubspec.yaml:46,49` (`flutter_launcher_icons`), `MOBILE/pubspec.yaml:56,58` (`flutter_native_splash`) | Logo utama aplikasi MoneyMate (226 KB) |
| `google_logo.png` | `MOBILE/assets/google_logo.png` | `MOBILE/lib/screens/login_screen.dart:522` (`Image.asset`, `20x20`) | Logo tombol "Lanjutkan dengan Google" (33 KB) |
| `logo.png` | `MOBILE/assets/logo.png` | `tidak ditemukan` (termasuk di folder `assets/`, tidak ada pemanggilan langsung di kode Dart) | File gambar PNG (103 KB) |
| `moneymate_logo.png` | `MOBILE/assets/moneymate_logo.png` | `tidak ditemukan` (termasuk di folder `assets/`, tidak ada pemanggilan langsung di kode Dart) | File gambar PNG (202 KB) |

---

## 2. Aset Gambar Native Platform

| Jenis Aset | Lokasi | Referensi di Kode / Konfigurasi |
|---|---|---|
| Ikon besar notifikasi Android | `MOBILE/android/app/src/main/res/drawable/ic_notification_large.png` | `MOBILE/lib/services/notification_service.dart:181` (`DrawableResourceAndroidBitmap('ic_notification_large')`) |
| Splash & launcher icons Android | `MOBILE/android/app/src/main/res/drawable-*/` (`android12splash.png`, `splash.png`, `ic_launcher_foreground.png`, `background.png`), `MOBILE/android/app/src/main/res/mipmap-*/` (`ic_launcher.png`, `ic_launcher_foreground.png`, `ic_launcher_round.png`) | Dihasilkan untuk `flutter_launcher_icons` & `flutter_native_splash` (`MOBILE/pubspec.yaml:43-64`) |
| AppIcon & LaunchImage iOS | `MOBILE/ios/Runner/Assets.xcassets/AppIcon.appiconset/`, `LaunchBackground.imageset/background.png`, `LaunchImage.imageset/` | Konfigurasi native iOS & `flutter_launcher_icons` / `flutter_native_splash` |
| AppIcon macOS | `MOBILE/macos/Runner/Assets.xcassets/AppIcon.appiconset/` (`app_icon_16.png` s.d. `app_icon_1024.png`) | Konfigurasi native macOS |
| Favicon & Web Icons | `MOBILE/web/favicon.png`, `MOBILE/web/icons/Icon-192.png`, `Icon-512.png`, `Icon-maskable-192.png`, `Icon-maskable-512.png` | Template web bawaan Flutter |

---

## 3. Gambar Runtime (Non-Bundled)

| Jenis | Lokasi Kode | Keterangan |
|---|---|---|
| `Image.network` | `MOBILE/lib/widgets/user_avatar.dart:44` | Avatar profil pengguna dari URL API (`ApiService.resolveMediaUrl`) |
| `Image.file` | `MOBILE/lib/screens/add_transaction_screen.dart:662` | Foto struk transaksi lokal dari kamera/galeri |

---

## 4. Aset Ikon Kustom & Font Ikon

- **Aset ikon SVG / file ikon vektor kustom (`.svg`)**: `tidak ditemukan`
- **File font kustom / icon font lokal (`.ttf` / `.otf` di `MOBILE/assets/` atau `fonts:` di `pubspec.yaml`)**: `tidak ditemukan`
- **Cupertino Icons (`CupertinoIcons.*`)**: Paket `cupertino_icons: ^1.0.6` terdaftar di `MOBILE/pubspec.yaml:15`, namun pemakaian `CupertinoIcons.*` di `MOBILE/lib/`: `tidak ditemukan`

---

## 5. Daftar Lengkap Ikon Material (`Icons.*`)

Seluruh ikon UI menggunakan Material Icons bawaan Flutter (`uses-material-design: true` di `MOBILE/pubspec.yaml:67`). Ditemukan **192** ikon unik di `MOBILE/lib/`:

- `Icons.access_time` — `MOBILE/lib/screens/otp_verification_screen.dart`
- `Icons.access_time_rounded` — `MOBILE/lib/screens/budget_screen.dart`
- `Icons.account_balance_wallet` — `MOBILE/lib/screens/add_goal_funds_screen.dart`, `MOBILE/lib/widgets/recent_activity.dart`
- `Icons.account_balance_wallet_outlined` — `MOBILE/lib/screens/add_transaction_screen.dart`, `MOBILE/lib/screens/adjust_balance_bottom_sheet.dart`, `MOBILE/lib/screens/ai_chat_screen.dart`, `MOBILE/lib/screens/budget_screen.dart`, `MOBILE/lib/screens/dashboard_screen.dart`, `MOBILE/lib/screens/goal_detail_screen.dart`, `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.account_balance_wallet_rounded` — `MOBILE/lib/utils/budget_icons.dart`
- `Icons.add` — `MOBILE/lib/navigation/main_navigation.dart`, `MOBILE/lib/screens/budget_screen.dart`, `MOBILE/lib/screens/dashboard_screen.dart`, `MOBILE/lib/screens/goals_screen.dart`, `MOBILE/lib/screens/home_screen.dart`, `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.add_alert_outlined` — `MOBILE/lib/screens/security_screen.dart`
- `Icons.add_circle_outline` — `MOBILE/lib/screens/dashboard_screen.dart`, `MOBILE/lib/screens/goal_detail_screen.dart`
- `Icons.add_circle_outline_rounded` — `MOBILE/lib/screens/dashboard_screen.dart`
- `Icons.add_circle_rounded` — `MOBILE/lib/utils/budget_icons.dart`
- `Icons.add_rounded` — `MOBILE/lib/screens/add_transaction_screen.dart`, `MOBILE/lib/screens/adjust_balance_bottom_sheet.dart`, `MOBILE/lib/screens/ai_insight_screen.dart`
- `Icons.analytics_outlined` — `MOBILE/lib/screens/ai_chat_screen.dart`
- `Icons.arrow_back` — `MOBILE/lib/screens/add_goal_funds_screen.dart`, `MOBILE/lib/screens/add_goal_screen.dart`, `MOBILE/lib/screens/add_transaction_screen.dart`, `MOBILE/lib/screens/forgot_password_screen.dart`, `MOBILE/lib/screens/goal_detail_screen.dart`, `MOBILE/lib/screens/goals_screen.dart`, `MOBILE/lib/screens/kelola_kategori_screen.dart`, `MOBILE/lib/screens/laporan_screen.dart`, `MOBILE/lib/screens/otp_verification_screen.dart`, `MOBILE/lib/screens/register_screen.dart`, `MOBILE/lib/screens/reset_password_screen.dart`, `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.arrow_back_ios_new` — `MOBILE/lib/screens/ai_chat_screen.dart`, `MOBILE/lib/screens/ai_insight_screen.dart`, `MOBILE/lib/screens/notification_screen.dart`
- `Icons.arrow_back_ios_new_rounded` — `MOBILE/lib/screens/edit_profile_screen.dart`, `MOBILE/lib/screens/help_center_screen.dart`, `MOBILE/lib/screens/security_screen.dart`
- `Icons.arrow_downward` — `MOBILE/lib/screens/add_transaction_screen.dart`, `MOBILE/lib/screens/transaction_screen.dart`, `MOBILE/lib/widgets/balance_card.dart`
- `Icons.arrow_forward` — `MOBILE/lib/screens/forgot_password_screen.dart`, `MOBILE/lib/screens/otp_verification_screen.dart`, `MOBILE/lib/screens/reset_password_screen.dart`
- `Icons.arrow_forward_ios_rounded` — `MOBILE/lib/screens/security_screen.dart`
- `Icons.arrow_forward_rounded` — `MOBILE/lib/screens/budget_screen.dart`, `MOBILE/lib/screens/detail_anggaran_screen.dart`, `MOBILE/lib/screens/goal_draft_success_modal.dart`, `MOBILE/lib/screens/password_success_modal.dart`
- `Icons.arrow_upward` — `MOBILE/lib/screens/add_transaction_screen.dart`, `MOBILE/lib/screens/transaction_screen.dart`, `MOBILE/lib/widgets/balance_card.dart`
- `Icons.attach_money` — `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.auto_awesome` — `MOBILE/lib/screens/add_goal_funds_screen.dart`, `MOBILE/lib/screens/add_goal_screen.dart`, `MOBILE/lib/screens/ai_chat_screen.dart`, `MOBILE/lib/screens/ai_insight_screen.dart`, `MOBILE/lib/screens/laporan_screen.dart`
- `Icons.badge_outlined` — `MOBILE/lib/screens/edit_profile_screen.dart`, `MOBILE/lib/screens/register_screen.dart`
- `Icons.bar_chart` — `MOBILE/lib/screens/ai_insight_screen.dart`
- `Icons.bar_chart_rounded` — `MOBILE/lib/navigation/main_navigation.dart`, `MOBILE/lib/screens/notification_settings_screen.dart`
- `Icons.beach_access` — `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.bolt` — `MOBILE/lib/screens/goals_screen.dart`
- `Icons.bolt_rounded` — `MOBILE/lib/utils/budget_icons.dart`
- `Icons.bookmark_added_rounded` — `MOBILE/lib/screens/goal_draft_success_modal.dart`
- `Icons.bookmark_border` — `MOBILE/lib/screens/add_goal_screen.dart`
- `Icons.bookmark_outline` — `MOBILE/lib/screens/goals_screen.dart`
- `Icons.build` — `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.calendar_month_outlined` — `MOBILE/lib/screens/add_goal_screen.dart`, `MOBILE/lib/screens/add_transaction_screen.dart`, `MOBILE/lib/screens/budget_screen.dart`
- `Icons.calendar_today_outlined` — `MOBILE/lib/screens/add_goal_screen.dart`, `MOBILE/lib/screens/add_transaction_screen.dart`, `MOBILE/lib/screens/goal_detail_screen.dart`
- `Icons.camera_alt_outlined` — `MOBILE/lib/screens/add_transaction_screen.dart`
- `Icons.camera_alt_rounded` — `MOBILE/lib/screens/edit_profile_screen.dart`
- `Icons.campaign_outlined` — `MOBILE/lib/utils/notification_helper.dart`
- `Icons.cancel_outlined` — `MOBILE/lib/screens/reset_password_screen.dart`
- `Icons.card_giftcard_outlined` — `MOBILE/lib/screens/dashboard_screen.dart`, `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.category_outlined` — `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.category_rounded` — `MOBILE/lib/utils/budget_icons.dart`
- `Icons.celebration` — `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.celebration_rounded` — `MOBILE/lib/utils/budget_icons.dart`
- `Icons.chair_outlined` — `MOBILE/lib/screens/dashboard_screen.dart`
- `Icons.check` — `MOBILE/lib/screens/adjust_balance_bottom_sheet.dart`, `MOBILE/lib/screens/budget_screen.dart`, `MOBILE/lib/screens/detail_anggaran_screen.dart`, `MOBILE/lib/screens/forgot_password_screen.dart`, `MOBILE/lib/screens/goal_funds_success_modal.dart`, `MOBILE/lib/screens/kelola_kategori_screen.dart`, `MOBILE/lib/screens/password_success_modal.dart`, `MOBILE/lib/screens/reset_password_screen.dart`
- `Icons.check_circle` — `MOBILE/lib/screens/add_goal_funds_screen.dart`, `MOBILE/lib/screens/add_transaction_screen.dart`, `MOBILE/lib/screens/adjust_balance_bottom_sheet.dart`, `MOBILE/lib/screens/reset_password_screen.dart`
- `Icons.check_circle_outline` — `MOBILE/lib/screens/add_goal_funds_screen.dart`, `MOBILE/lib/screens/add_goal_screen.dart`, `MOBILE/lib/screens/adjust_balance_bottom_sheet.dart`, `MOBILE/lib/screens/forgot_password_screen.dart`, `MOBILE/lib/screens/otp_verification_screen.dart`, `MOBILE/lib/utils/notification_helper.dart`
- `Icons.check_circle_rounded` — `MOBILE/lib/screens/add_transaction_screen.dart`
- `Icons.check_rounded` — `MOBILE/lib/screens/budget_screen.dart`, `MOBILE/lib/screens/detail_anggaran_screen.dart`
- `Icons.chevron_left_rounded` — `MOBILE/lib/screens/budget_screen.dart`, `MOBILE/lib/screens/detail_anggaran_screen.dart`, `MOBILE/lib/screens/notification_settings_screen.dart`
- `Icons.chevron_right` — `MOBILE/lib/screens/add_transaction_screen.dart`, `MOBILE/lib/screens/budget_screen.dart`, `MOBILE/lib/screens/dashboard_screen.dart`
- `Icons.chevron_right_rounded` — `MOBILE/lib/screens/add_transaction_screen.dart`, `MOBILE/lib/screens/adjust_balance_bottom_sheet.dart`, `MOBILE/lib/screens/budget_screen.dart`
- `Icons.circle` — `MOBILE/lib/screens/budget_screen.dart`, `MOBILE/lib/screens/dashboard_screen.dart`, `MOBILE/lib/screens/detail_anggaran_screen.dart`, `MOBILE/lib/screens/forgot_password_screen.dart`, `MOBILE/lib/screens/goals_screen.dart`, `MOBILE/lib/screens/reset_password_screen.dart`, `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.clear` — `MOBILE/lib/screens/help_center_screen.dart`
- `Icons.close` — `MOBILE/lib/screens/add_goal_funds_screen.dart`, `MOBILE/lib/screens/adjust_balance_bottom_sheet.dart`, `MOBILE/lib/screens/goals_screen.dart`, `MOBILE/lib/screens/login_error_screen.dart`, `MOBILE/lib/screens/login_screen.dart`, `MOBILE/lib/screens/register_screen.dart`, `MOBILE/lib/screens/security_screen.dart`
- `Icons.close_rounded` — `MOBILE/lib/screens/edit_profile_screen.dart`
- `Icons.cloud_off_rounded` — `MOBILE/lib/screens/laporan_screen.dart`
- `Icons.copy_rounded` — `MOBILE/lib/screens/login_screen.dart`
- `Icons.date_range_rounded` — `MOBILE/lib/screens/laporan_screen.dart`
- `Icons.delete_outline` — `MOBILE/lib/screens/add_transaction_screen.dart`, `MOBILE/lib/screens/goal_detail_screen.dart`, `MOBILE/lib/screens/goals_screen.dart`, `MOBILE/lib/screens/kelola_kategori_screen.dart`, `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.delete_outline_rounded` — `MOBILE/lib/screens/budget_screen.dart`, `MOBILE/lib/screens/detail_anggaran_screen.dart`, `MOBILE/lib/screens/security_screen.dart`
- `Icons.description_outlined` — `MOBILE/lib/screens/add_transaction_screen.dart`
- `Icons.devices_other_rounded` — `MOBILE/lib/screens/security_screen.dart`
- `Icons.diamond` — `MOBILE/lib/screens/add_goal_funds_screen.dart`, `MOBILE/lib/screens/add_goal_screen.dart`, `MOBILE/lib/screens/goal_detail_screen.dart`, `MOBILE/lib/screens/goals_screen.dart`
- `Icons.directions_bus_rounded` — `MOBILE/lib/utils/budget_icons.dart`
- `Icons.directions_car` — `MOBILE/lib/screens/add_goal_funds_screen.dart`, `MOBILE/lib/screens/add_goal_screen.dart`, `MOBILE/lib/screens/goal_detail_screen.dart`, `MOBILE/lib/screens/goals_screen.dart`, `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.directions_car_outlined` — `MOBILE/lib/screens/dashboard_screen.dart`, `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.directions_car_rounded` — `MOBILE/lib/utils/budget_icons.dart`
- `Icons.done_all` — `MOBILE/lib/screens/ai_chat_screen.dart`
- `Icons.edit_calendar` — `MOBILE/lib/screens/add_goal_screen.dart`
- `Icons.edit_note` — `MOBILE/lib/screens/goal_draft_success_modal.dart`, `MOBILE/lib/screens/goals_screen.dart`
- `Icons.edit_note_outlined` — `MOBILE/lib/screens/add_transaction_screen.dart`
- `Icons.edit_outlined` — `MOBILE/lib/screens/detail_anggaran_screen.dart`, `MOBILE/lib/screens/kelola_kategori_screen.dart`, `MOBILE/lib/screens/otp_verification_screen.dart`
- `Icons.edit_rounded` — `MOBILE/lib/screens/profile_screen.dart`
- `Icons.email_outlined` — `MOBILE/lib/screens/edit_profile_screen.dart`, `MOBILE/lib/screens/forgot_password_screen.dart`, `MOBILE/lib/screens/login_error_screen.dart`, `MOBILE/lib/screens/login_screen.dart`, `MOBILE/lib/screens/register_screen.dart`
- `Icons.emoji_events_outlined` — `MOBILE/lib/screens/dashboard_screen.dart`, `MOBILE/lib/screens/goal_detail_screen.dart`, `MOBILE/lib/screens/goals_screen.dart`
- `Icons.emoji_events_rounded` — `MOBILE/lib/utils/budget_icons.dart`
- `Icons.error_outline` — `MOBILE/lib/screens/login_error_screen.dart`, `MOBILE/lib/screens/login_screen.dart`, `MOBILE/lib/screens/register_screen.dart`, `MOBILE/lib/utils/notification_helper.dart`
- `Icons.favorite_rounded` — `MOBILE/lib/utils/budget_icons.dart`
- `Icons.fitness_center` — `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.flag` — `MOBILE/lib/screens/add_goal_funds_screen.dart`, `MOBILE/lib/screens/goal_detail_screen.dart`, `MOBILE/lib/screens/goals_screen.dart`
- `Icons.flag_outlined` — `MOBILE/lib/screens/add_goal_screen.dart`, `MOBILE/lib/screens/dashboard_screen.dart`
- `Icons.flag_rounded` — `MOBILE/lib/screens/notification_screen.dart`
- `Icons.flash_on` — `MOBILE/lib/screens/add_goal_funds_screen.dart`
- `Icons.flight` — `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.flight_takeoff` — `MOBILE/lib/screens/add_goal_funds_screen.dart`, `MOBILE/lib/screens/add_goal_screen.dart`, `MOBILE/lib/screens/goal_detail_screen.dart`, `MOBILE/lib/screens/goals_screen.dart`
- `Icons.flight_takeoff_rounded` — `MOBILE/lib/utils/budget_icons.dart`
- `Icons.g_mobiledata` — `MOBILE/lib/screens/login_screen.dart`
- `Icons.gpp_maybe_outlined` — `MOBILE/lib/screens/login_screen.dart`
- `Icons.help_outline` — `MOBILE/lib/screens/add_goal_screen.dart`
- `Icons.help_outline_rounded` — `MOBILE/lib/screens/password_success_modal.dart`, `MOBILE/lib/screens/profile_screen.dart`
- `Icons.history` — `MOBILE/lib/screens/goal_detail_screen.dart`, `MOBILE/lib/screens/password_success_modal.dart`
- `Icons.home` — `MOBILE/lib/screens/add_goal_funds_screen.dart`, `MOBILE/lib/screens/add_goal_screen.dart`, `MOBILE/lib/screens/goal_detail_screen.dart`, `MOBILE/lib/screens/goals_screen.dart`, `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.home_rounded` — `MOBILE/lib/navigation/main_navigation.dart`, `MOBILE/lib/utils/budget_icons.dart`
- `Icons.hourglass_top_rounded` — `MOBILE/lib/screens/add_transaction_screen.dart`
- `Icons.inbox_outlined` — `MOBILE/lib/screens/budget_screen.dart`
- `Icons.info_outline` — `MOBILE/lib/screens/login_error_screen.dart`
- `Icons.info_outline_rounded` — `MOBILE/lib/screens/ai_insight_screen.dart`
- `Icons.insights_rounded` — `MOBILE/lib/screens/ai_insight_screen.dart`
- `Icons.keyboard_arrow_down_rounded` — `MOBILE/lib/screens/laporan_screen.dart`
- `Icons.laptop_mac` — `MOBILE/lib/screens/add_goal_funds_screen.dart`, `MOBILE/lib/screens/add_goal_screen.dart`, `MOBILE/lib/screens/goal_detail_screen.dart`, `MOBILE/lib/screens/goals_screen.dart`
- `Icons.laptop_mac_outlined` — `MOBILE/lib/screens/ai_chat_screen.dart`
- `Icons.laptop_mac_rounded` — `MOBILE/lib/utils/budget_icons.dart`
- `Icons.length` — `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.lightbulb` — `MOBILE/lib/screens/goal_detail_screen.dart`, `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.lightbulb_outline` — `MOBILE/lib/screens/ai_chat_screen.dart`, `MOBILE/lib/screens/ai_insight_screen.dart`, `MOBILE/lib/screens/forgot_password_screen.dart`, `MOBILE/lib/screens/goals_screen.dart`
- `Icons.lightbulb_outline_rounded` — `MOBILE/lib/screens/notification_settings_screen.dart`
- `Icons.local_cafe` — `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.local_cafe_rounded` — `MOBILE/lib/utils/budget_icons.dart`
- `Icons.local_hospital` — `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.local_offer_outlined` — `MOBILE/lib/screens/add_transaction_screen.dart`, `MOBILE/lib/screens/adjust_balance_bottom_sheet.dart`
- `Icons.lock_outline` — `MOBILE/lib/screens/login_error_screen.dart`, `MOBILE/lib/screens/login_screen.dart`, `MOBILE/lib/screens/otp_verification_screen.dart`, `MOBILE/lib/screens/register_screen.dart`, `MOBILE/lib/screens/reset_password_screen.dart`
- `Icons.lock_reset` — `MOBILE/lib/screens/forgot_password_screen.dart`
- `Icons.lock_reset_rounded` — `MOBILE/lib/screens/security_screen.dart`
- `Icons.logout_rounded` — `MOBILE/lib/screens/profile_screen.dart`
- `Icons.mark_email_read_outlined` — `MOBILE/lib/screens/otp_verification_screen.dart`
- `Icons.medical_services_outlined` — `MOBILE/lib/screens/dashboard_screen.dart`, `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.medical_services_rounded` — `MOBILE/lib/utils/budget_icons.dart`
- `Icons.menu_book_outlined` — `MOBILE/lib/screens/dashboard_screen.dart`, `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.menu_book_rounded` — `MOBILE/lib/utils/budget_icons.dart`
- `Icons.more_vert` — `MOBILE/lib/screens/goal_detail_screen.dart`
- `Icons.more_vert_rounded` — `MOBILE/lib/screens/detail_anggaran_screen.dart`
- `Icons.movie` — `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.movie_creation_outlined` — `MOBILE/lib/screens/dashboard_screen.dart`, `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.music_note` — `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.north_east_rounded` — `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.notifications_active_outlined` — `MOBILE/lib/screens/add_goal_screen.dart`
- `Icons.notifications_none` — `MOBILE/lib/screens/ai_chat_screen.dart`, `MOBILE/lib/screens/dashboard_screen.dart`, `MOBILE/lib/screens/goals_screen.dart`
- `Icons.notifications_off_outlined` — `MOBILE/lib/screens/notification_screen.dart`, `MOBILE/lib/screens/notification_settings_screen.dart`
- `Icons.notifications_rounded` — `MOBILE/lib/screens/notification_screen.dart`, `MOBILE/lib/screens/notification_settings_screen.dart`, `MOBILE/lib/screens/profile_screen.dart`
- `Icons.palette_outlined` — `MOBILE/lib/screens/add_goal_screen.dart`
- `Icons.person_outline` — `MOBILE/lib/screens/register_screen.dart`
- `Icons.person_outline_rounded` — `MOBILE/lib/navigation/main_navigation.dart`, `MOBILE/lib/screens/edit_profile_screen.dart`
- `Icons.pets` — `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.phone_android_rounded` — `MOBILE/lib/screens/security_screen.dart`
- `Icons.phone_outlined` — `MOBILE/lib/screens/edit_profile_screen.dart`, `MOBILE/lib/screens/register_screen.dart`
- `Icons.photo_library_outlined` — `MOBILE/lib/screens/add_transaction_screen.dart`, `MOBILE/lib/screens/edit_profile_screen.dart`
- `Icons.pie_chart_outline` — `MOBILE/lib/screens/ai_chat_screen.dart`
- `Icons.push_pin` — `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.push_pin_outlined` — `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.receipt_long` — `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.receipt_long_outlined` — `MOBILE/lib/screens/add_transaction_screen.dart`, `MOBILE/lib/screens/ai_chat_screen.dart`, `MOBILE/lib/screens/dashboard_screen.dart`, `MOBILE/lib/screens/detail_anggaran_screen.dart`, `MOBILE/lib/screens/laporan_screen.dart`, `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.receipt_long_rounded` — `MOBILE/lib/navigation/main_navigation.dart`, `MOBILE/lib/utils/budget_icons.dart`
- `Icons.receipt_outlined` — `MOBILE/lib/screens/dashboard_screen.dart`, `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.redeem_outlined` — `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.refresh` — `MOBILE/lib/screens/add_transaction_screen.dart`, `MOBILE/lib/screens/goals_screen.dart`, `MOBILE/lib/screens/home_screen.dart`
- `Icons.refresh_rounded` — `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.remove` — `MOBILE/lib/screens/adjust_balance_bottom_sheet.dart`
- `Icons.remove_circle_outline_rounded` — `MOBILE/lib/screens/dashboard_screen.dart`
- `Icons.restaurant` — `MOBILE/lib/screens/kelola_kategori_screen.dart`, `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.restaurant_outlined` — `MOBILE/lib/screens/dashboard_screen.dart`
- `Icons.restaurant_rounded` — `MOBILE/lib/screens/detail_anggaran_screen.dart`, `MOBILE/lib/utils/budget_icons.dart`
- `Icons.savings` — `MOBILE/lib/screens/add_goal_funds_screen.dart`, `MOBILE/lib/screens/add_goal_screen.dart`, `MOBILE/lib/screens/goal_detail_screen.dart`, `MOBILE/lib/screens/goals_screen.dart`
- `Icons.savings_outlined` — `MOBILE/lib/screens/ai_insight_screen.dart`, `MOBILE/lib/screens/goal_detail_screen.dart`
- `Icons.savings_rounded` — `MOBILE/lib/utils/budget_icons.dart`
- `Icons.school` — `MOBILE/lib/screens/add_goal_funds_screen.dart`, `MOBILE/lib/screens/add_goal_screen.dart`, `MOBILE/lib/screens/goal_detail_screen.dart`, `MOBILE/lib/screens/goals_screen.dart`, `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.school_outlined` — `MOBILE/lib/screens/dashboard_screen.dart`, `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.school_rounded` — `MOBILE/lib/utils/budget_icons.dart`
- `Icons.search` — `MOBILE/lib/screens/add_transaction_screen.dart`, `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.search_off_rounded` — `MOBILE/lib/screens/help_center_screen.dart`
- `Icons.search_rounded` — `MOBILE/lib/screens/help_center_screen.dart`
- `Icons.security_rounded` — `MOBILE/lib/screens/profile_screen.dart`
- `Icons.send_rounded` — `MOBILE/lib/screens/ai_chat_screen.dart`
- `Icons.shield_outlined` — `MOBILE/lib/screens/otp_verification_screen.dart`, `MOBILE/lib/screens/reset_password_screen.dart`
- `Icons.shopping_bag` — `MOBILE/lib/widgets/recent_activity.dart`
- `Icons.shopping_bag_outlined` — `MOBILE/lib/screens/dashboard_screen.dart`, `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.shopping_bag_rounded` — `MOBILE/lib/utils/budget_icons.dart`
- `Icons.shopping_cart` — `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.show_chart` — `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.smart_toy_outlined` — `MOBILE/lib/screens/ai_chat_screen.dart`, `MOBILE/lib/screens/ai_insight_screen.dart`, `MOBILE/lib/screens/dashboard_screen.dart`
- `Icons.south_west_rounded` — `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.sports_esports_outlined` — `MOBILE/lib/screens/transaction_screen.dart`
- `Icons.sports_soccer` — `MOBILE/lib/screens/kelola_kategori_screen.dart`
- `Icons.star` — `MOBILE/lib/screens/goal_funds_success_modal.dart`
- `Icons.swap_horiz_rounded` — `MOBILE/lib/screens/ai_insight_screen.dart`
- `Icons.sync_rounded` — `MOBILE/lib/screens/budget_screen.dart`, `MOBILE/lib/screens/detail_anggaran_screen.dart`
- `Icons.thumb_up_rounded` — `MOBILE/lib/screens/notification_screen.dart`
- `Icons.tips_and_updates` — `MOBILE/lib/screens/add_goal_screen.dart`
- `Icons.tips_and_updates_outlined` — `MOBILE/lib/screens/ai_insight_screen.dart`
- `Icons.track_changes` — `MOBILE/lib/screens/dashboard_screen.dart`
- `Icons.trending_down_rounded` — `MOBILE/lib/screens/ai_insight_screen.dart`
- `Icons.trending_up` — `MOBILE/lib/screens/add_goal_screen.dart`, `MOBILE/lib/screens/goal_detail_screen.dart`
- `Icons.trending_up_rounded` — `MOBILE/lib/screens/ai_insight_screen.dart`, `MOBILE/lib/utils/budget_icons.dart`
- `Icons.tune_rounded` — `MOBILE/lib/screens/detail_anggaran_screen.dart`
- `Icons.verified_outlined` — `MOBILE/lib/screens/goal_detail_screen.dart`
- `Icons.verified_rounded` — `MOBILE/lib/screens/ai_insight_screen.dart`, `MOBILE/lib/screens/budget_screen.dart`
- `Icons.verified_user_outlined` — `MOBILE/lib/screens/password_success_modal.dart`
- `Icons.verified_user_rounded` — `MOBILE/lib/screens/budget_screen.dart`, `MOBILE/lib/screens/detail_anggaran_screen.dart`, `MOBILE/lib/screens/security_screen.dart`
- `Icons.visibility_off_outlined` — `MOBILE/lib/screens/dashboard_screen.dart`, `MOBILE/lib/screens/login_error_screen.dart`, `MOBILE/lib/screens/login_screen.dart`, `MOBILE/lib/screens/register_screen.dart`, `MOBILE/lib/screens/reset_password_screen.dart`, `MOBILE/lib/screens/security_screen.dart`
- `Icons.visibility_outlined` — `MOBILE/lib/screens/ai_insight_screen.dart`, `MOBILE/lib/screens/dashboard_screen.dart`, `MOBILE/lib/screens/login_error_screen.dart`, `MOBILE/lib/screens/login_screen.dart`, `MOBILE/lib/screens/register_screen.dart`, `MOBILE/lib/screens/reset_password_screen.dart`, `MOBILE/lib/screens/security_screen.dart`
- `Icons.warning_amber_rounded` — `MOBILE/lib/screens/ai_insight_screen.dart`, `MOBILE/lib/screens/budget_screen.dart`, `MOBILE/lib/screens/notification_screen.dart`, `MOBILE/lib/screens/notification_settings_screen.dart`, `MOBILE/lib/screens/security_screen.dart`
- `Icons.work_outline` — `MOBILE/lib/screens/dashboard_screen.dart`, `MOBILE/lib/screens/transaction_screen.dart`
