# Spesifikasi Komponen UI (Flutter `MOBILE/`)

Dokumen ini mencatat ukuran, warna, font, radius, dan state komponen **tombol**, **input**, **card**, dan **bottom navigation** berdasarkan implementasi aktual di `MOBILE/lib/`.  
Font dasar aplikasi berasal dari `AppTheme.lightTheme` (`MOBILE/lib/utils/theme.dart:47`) yaitu **`Plus Jakarta Sans`** (`GoogleFonts.plusJakartaSansTextTheme()`), sedangkan properti tipografi, ukuran, warna, radius, atau state yang tidak didefinisikan secara eksplisit di kode ditandai **`tidak ditemukan`**.

---

## 1. Tombol (Button)

### 1.1 Primary CTA Button (`ElevatedButton` / `ElevatedButton.icon`)
Dipakai sebagai tombol aksi utama di layar autentikasi, transaksi, profil, budget, dan goals.

- **Varian A — Auth & Form Standard (`login_screen.dart:444-470`, `register_screen.dart:325-351`, `edit_profile_screen.dart:291-321`)**
  - **Ukuran**: `width: double.infinity`, `height: 50`, `elevation: 0`; indikator loading `22x22` (`strokeWidth: 2.5`).
  - **Warna**: Background `AppColors.primaryBrown` (`#592314`); teks `Colors.white` (`#FFFFFF`); spinner `Colors.white`.
  - **Font**: Family `Plus Jakarta Sans` (tema), `fontSize: 15`, `fontWeight: FontWeight.bold`. `letterSpacing` & `height`: `tidak ditemukan`.
  - **Radius**: `BorderRadius.circular(16)`.
  - **State**:
    - `default`: aktif (`onPressed` terpasang).
    - `disabled` & `loading`: saat `_isLoading == true`, `onPressed: null` dan child diganti `CircularProgressIndicator`.
    - `hover` / `pressed` / `focused` eksplisit: `tidak ditemukan` (menggunakan perilaku bawaan Material 3).

- **Varian B — Form Transaksi & Modal Budget (`add_transaction_screen.dart:1434-1451`, `budget_screen.dart:528-608`, `budget_screen.dart:891-954`, `password_success_modal.dart:135`)**
  - **Ukuran**: `width: double.infinity`, `height: 52` (`add_transaction_screen.dart:1436`, `password_success_modal.dart:135`) atau `height: 50` (`budget_screen.dart:530, 893`), `elevation: 0`.
  - **Warna**: Background `AppColors.primaryBrown` (`#592314`) atau `#4A2518` (`budget_screen.dart:533, 896`) atau `#4A2511` (`password_success_modal.dart:135`); teks & ikon `Colors.white`.
  - **Font**: Family `Plus Jakarta Sans`, `fontSize: 15` (`add_transaction_screen.dart:1448`), `14` (`budget_screen.dart:605, 951`), atau `16` (`password_success_modal.dart:135`), `fontWeight: FontWeight.bold` (`w600` di `password_success_modal.dart`). `letterSpacing` & `height`: `tidak ditemukan`.
  - **Radius**: `BorderRadius.circular(16)`.
  - **State**:
    - `default`: aktif.
    - `disabled`: `onPressed: tempSelected.isEmpty ? null : ...` (`add_transaction_screen.dart:1438-1440`); di `budget_screen.dart` tidak ditemukan state `disabled`.
    - `loading` / `hover` / `pressed` eksplisit: `tidak ditemukan`.

- **Varian C — Auth Recovery & Reset (`forgot_password_screen.dart`, `otp_verification_screen.dart:362-399`, `reset_password_screen.dart:456-495`, `login_error_screen.dart:365`)**
  - **Ukuran**: `width: double.infinity`, `height: 48`, `elevation: 0`; spinner `20x20` (`strokeWidth: 2`); ikon `Icons.arrow_forward` `size: 18`.
  - **Warna**: Background `AppColors.primaryBrown` (`#592314`); teks, ikon, dan spinner `Colors.white`.
  - **Font**: Family `Plus Jakarta Sans`, `fontSize: 14`, `fontWeight: FontWeight.bold`. `letterSpacing` & `height`: `tidak ditemukan`.
  - **Radius**: `BorderRadius.circular(12)`.
  - **State**:
    - `default`: aktif.
    - `disabled` & `loading`: saat `_isLoading == true`, `onPressed: null` dengan `CircularProgressIndicator`.
    - `hover` / `pressed` / `focused` eksplisit: `tidak ditemukan`.

- **Varian D — Pill CTA Goals & Transaksi Kosong (`add_goal_screen.dart:606-745`, `add_goal_funds_screen.dart:272-292`, `transaction_screen.dart:244-265`, `goals_screen.dart:662`)**
  - **Ukuran**:
    - `add_goal_screen.dart:608`: `width: double.infinity`, `height: 54`.
    - `add_goal_funds_screen.dart:274`: `width: double.infinity`, `height: 56`.
    - `transaction_screen.dart:246`: `width: double.infinity`, `height: 48`.
    - `goals_screen.dart:662`: `height: 44`.
  - **Warna**: Background `AppColors.primaryBrown` (`#592314`) atau `#8A3A23` (`add_goal_funds_screen.dart:277`); teks & ikon `Colors.white`.
  - **Font**: Family `Plus Jakarta Sans`, `fontSize: 16` (`add_goal_screen.dart:735`), `13` (`goals_screen.dart`), atau default (`transaction_screen.dart:262`); `fontWeight: FontWeight.bold`.
  - **Radius**: `BorderRadius.circular(27)` (`add_goal_screen.dart:740`), `28` (`add_goal_funds_screen.dart:279`), `24` (`transaction_screen.dart:257`), `21` (`goals_screen.dart`).
  - **State**:
    - `default`: aktif.
    - `disabled` & `loading`: pada `add_goal_screen.dart:610-731` dan `add_goal_funds_screen.dart:283-292`, saat `_isSaving` / `_isSubmitting == true`, `onPressed: null` dan menampilkan `CircularProgressIndicator`. Di `transaction_screen.dart` dan `goals_screen.dart`: `tidak ditemukan`.
    - `hover` / `pressed` / `focused` eksplisit: `tidak ditemukan`.

- **Varian E — Compact / Inline Elevated & Filled (`ai_insight_screen.dart:416, 695, 1012`, `ai_chat_screen.dart:210`)**
  - **Ukuran**: `height: 44` (`ai_insight_screen.dart:1012`) atau mengikuti padding/isi; `FilledButton` (`ai_chat_screen.dart:210`).
  - **Warna**: Background `AppColors.primaryBrown` (`#592314`); teks `Colors.white`.
  - **Font**: Family `Plus Jakarta Sans`, `fontSize: 11–12`, `fontWeight: FontWeight.bold`.
  - **Radius**: `BorderRadius.circular(14)` (`ai_insight_screen.dart:416, 695`), `BorderRadius.circular(20)` (`ai_insight_screen.dart:1012`).
  - **State**: `FilledButton` di `ai_chat_screen.dart:210` mendukung `disabled` (`onPressed: null`) dan `loading`; yang lain hanya `default`. `hover`/`pressed`/`focused`: `tidak ditemukan`.

---

### 1.2 Secondary & Outlined Button (`OutlinedButton` / `OutlinedButton.icon`)
- **Varian A — Google Sign-In (`login_screen.dart:493-543`)**
  - **Ukuran**: `width: double.infinity`, `height: 50`, `elevation: 0`; logo `20x20`; spinner `22x22` (`strokeWidth: 2.5`).
  - **Warna**: Background `Colors.white`; border `AppColors.inputBorder` (`#EFE8E0`); teks `AppColors.textDark` (`#221F1F`); spinner `AppColors.primaryBrown` (`#592314`).
  - **Font**: Family `Plus Jakarta Sans`, `fontSize: 14`, `fontWeight: FontWeight.w600`.
  - **Radius**: `BorderRadius.circular(16)`.
  - **State**:
    - `default`: aktif.
    - `disabled` & `loading`: `(_isLoading || _isGoogleLoading) ? null : _handleGoogleLogin`, menampilkan `CircularProgressIndicator`.
    - `hover` / `pressed` / `focused` eksplisit: `tidak ditemukan`.

- **Varian B — Destructive Outlined / Logout (`profile_screen.dart:186-206`)**
  - **Ukuran**: `width: double.infinity`, `height: 48`, ikon `Icons.logout_rounded` `size: 18`.
  - **Warna**: Background `Colors.white`; border `#EF9A9A`; teks & ikon `#E53935`.
  - **Font**: Family `Plus Jakarta Sans`, `fontSize: 13`, `fontWeight: FontWeight.bold`.
  - **Radius**: `BorderRadius.circular(16)`.
  - **State**: `default` saja. `disabled` / `loading` / `hover` / `pressed` / `focused`: `tidak ditemukan`.

- **Varian C — AI Insight & AI Chat Outlined (`ai_insight_screen.dart:901, 1060`, `ai_chat_screen.dart:199`)**
  - **Ukuran**: `height: 44` (`ai_insight_screen.dart`).
  - **Warna**: Border `#8C381E` (`ai_insight_screen.dart`) atau `AppColors.inputBorder` (`#EFE8E0`, `ai_chat_screen.dart:199`); teks `AppColors.textMuted` (`#8C837B`) di `ai_chat_screen.dart`.
  - **Font**: Family `Plus Jakarta Sans`, `fontSize: 12–13`, `fontWeight: FontWeight.bold` (`901`) / `FontWeight.w600` (`1060`).
  - **Radius**: `BorderRadius.circular(10)` (`901`) atau `BorderRadius.circular(20)` (`1060`).
  - **State**: `ai_chat_screen.dart:199` memiliki `disabled` (`onPressed: null`) dan `loading`; `ai_insight_screen.dart` hanya `default`.

---

### 1.3 Destructive / Dialog Action Button (`ElevatedButton` / `FilledButton`)
Dipakai di dialog konfirmasi hapus (`security_screen.dart:372`, `goals_screen.dart:68`, `kelola_kategori_screen.dart:239`, `profile_screen.dart:43`, `transaction_screen.dart:658`).
- **Ukuran**: mengikuti konten dialog (`AlertDialog.actions`), lebar/tinggi tidak diset tetap (`tidak ditemukan`).
- **Warna**: Background `#DC2626` (`security_screen.dart`, `goals_screen.dart`, `transaction_screen.dart`), `AppColors.errorText` (`#D32F2F`, `kelola_kategori_screen.dart:240`), atau `#E53935` (`profile_screen.dart:43`); teks `Colors.white`.
- **Font**: Family `Plus Jakarta Sans`, `fontWeight: FontWeight.bold`; `fontSize` eksplisit: `tidak ditemukan` (default dialog button).
- **Radius**: `BorderRadius.circular(20)` (`security_screen.dart:374`, `goals_screen.dart:70`), `BorderRadius.circular(12)` (`profile_screen.dart:43`), atau default Material (`transaction_screen.dart:658`).
- **State**: `default` saja. `disabled` / `loading` / `hover` / `pressed`: `tidak ditemukan`.

---

### 1.4 Text Button & Secondary Pill (`TextButton` / `TextButton.icon` / `accessibleTextButtonStyle`)
- **Varian A — Shared Accessible Text Button (`MOBILE/lib/widgets/accessible_touch.dart:85-97`, dipakai misal di `login_screen.dart:427-439`)**
  - **Ukuran**: `minimumSize: Size(0, 44)` (`kMinTouchTarget = 44.0`), `padding: EdgeInsets.symmetric(horizontal: 8, vertical: 12)`, `tapTargetSize: MaterialTapTargetSize.padded`.
  - **Warna**: Background transparan; `foregroundColor` parameter opsional (di `login_screen.dart:431`: `AppColors.accentOrange` `#D95B27`).
  - **Font**: Family `Plus Jakarta Sans`, di `login_screen.dart:436-437` `fontSize: 12`, `fontWeight: FontWeight.w600`.
  - **Radius**: default `TextButton` Material (`tidak ditemukan` override).
  - **State**: `default`. `disabled` / `hover` / `pressed`: `tidak ditemukan`.

- **Varian B — Secondary Full-Width Filled TextButton (`add_goal_funds_screen.dart:311-334`, `budget_screen.dart:610-628, 959, 1450-1460`)**
  - **Ukuran**: `width: double.infinity`, `height: 56` (`add_goal_funds_screen.dart:313`) atau `height: 48` (`budget_screen.dart:612, 958, 1450`).
  - **Warna**: Background `Colors.white` dengan teks/ikon `#8A3A23` (`add_goal_funds_screen.dart:316, 325, 332`), atau background `#F3EDE4` dengan teks `#2E150D` (`budget_screen.dart:615, 622, 1453, 1459`).
  - **Font**: Family `Plus Jakarta Sans`, `fontSize: 16` (`add_goal_funds_screen.dart:330`), `14` (`budget_screen.dart:624`), atau `13` (`budget_screen.dart:1459`); `fontWeight: FontWeight.bold`.
  - **Radius**: `BorderRadius.circular(28)` (`add_goal_funds_screen.dart:318`), `BorderRadius.circular(16)` (`budget_screen.dart:616`), `BorderRadius.circular(14)` (`budget_screen.dart:1454`).
  - **State**: `default`. `disabled` / `loading` / `hover`: `tidak ditemukan`.

---

### 1.5 Icon Button, MinTapTarget & FloatingActionButton
- **`AccessibleIconButton` (`MOBILE/lib/widgets/accessible_touch.dart:51-82`)**
  - **Ukuran**: `minimumSize: Size(44, 44)` (`kMinTouchTarget = 44.0`), `iconSize: 20` (default), `padding: EdgeInsets.zero`, `tapTargetSize: MaterialTapTargetSize.padded`.
  - **Warna**: `color` parameter opsional (default tema Material).
  - **Font**: tidak ada teks (`tidak ditemukan`).
  - **Radius**: default `IconButton` Material (`tidak ditemukan`).
  - **State**: `default`, `disabled` jika `onPressed == null`. `hover` / `pressed` eksplisit: `tidak ditemukan`.

- **`MinTapTarget` (`MOBILE/lib/widgets/accessible_touch.dart:8-47`)**
  - **Ukuran**: `minWidth: 44.0`, `minHeight: 44.0` (`kMinTouchTarget`).
  - **Warna**: transparan (`InkWell`).
  - **Font**: sesuai child.
  - **Radius**: `BorderRadius.circular(8)` (default di `accessible_touch.dart:40`, bisa di-override via parameter `borderRadius`).
  - **State**: `default` + ripple `InkWell` saat ditekan (`onTap`). `disabled` / `hover`: `tidak ditemukan`.

- **`FloatingActionButton.extended` (`goals_screen.dart:522-535`, `home_screen.dart:94-107`)**
  - **Ukuran**: default `FloatingActionButton.extended` Material (`tidak ditemukan` width/height eksplisit).
  - **Warna**: Background `AppColors.primaryBrown` (`#592314`, `goals_screen.dart:532`) atau `#6366F1` (`home_screen.dart:95`); teks & ikon `Colors.white`.
  - **Font**: Family `Plus Jakarta Sans`, `fontWeight: FontWeight.bold`; `fontSize` eksplisit: `tidak ditemukan`.
  - **Radius**: default `FloatingActionButton.extended` Material (`tidak ditemukan` override).
  - **State**: `default` saja.

---

## 2. Input (Form Field, OTP, Nominal, Search, Dropdown)

### 2.1 Auth & Profile Form Input (`TextFormField`)
Dipakai di `login_screen.dart:341-423`, `register_screen.dart:158-270, 391-417`, `edit_profile_screen.dart:354-383`.
- **Ukuran**: `width` mengikuti parent (`double.infinity`), `contentPadding`: `EdgeInsets.symmetric(vertical: 14, horizontal: 16)`, `prefixIcon` `size: 20`, `suffixIcon` `size: 20`.
- **Warna**:
  - `fillColor`: `AppColors.inputBg` (`#FAF8F5` di `login_screen.dart:360`, `edit_profile_screen.dart:367`, `security_screen.dart:124`) atau `AppColors.cardWhite` (`#FFFFFF` di `register_screen.dart:402`).
  - `hintStyle` & icon: `AppColors.textMuted` (`#8C837B`); di `edit_profile_screen.dart:365` `prefixIcon` berwarna `AppColors.primaryBrown` (`#592314`).
  - Text input: `AppColors.textDark` (`#221F1F`, `edit_profile_screen.dart:361`).
  - Border `enabledBorder`: `AppColors.inputBorder` (`#EFE8E0`).
  - Border `focusedBorder`: `AppColors.primaryBrown` (`#592314`, `width: 1` di login/register atau `width: 1.5` di `edit_profile_screen.dart:379`).
  - Border `errorBorder`: `AppColors.errorText` (`#D32F2F`, `login_screen.dart:370`, `register_screen.dart:412`).
  - Border `focusedErrorBorder`: `AppColors.errorText` (`#D32F2F`, `width: 1.5`, `login_screen.dart:373`, `register_screen.dart:415`).
- **Font**: Family `Plus Jakarta Sans`, `hintStyle` `fontSize: 13`, `textStyle` `fontSize: 14` (`edit_profile_screen.dart:361`); `label` di atas input `fontSize: 12`, `fontWeight: FontWeight.w600`, `color: AppColors.textDark` (`login_screen.dart:581-585`, `register_screen.dart:383-387`) atau `fontSize: 13` (`edit_profile_screen.dart:336`).
- **Radius**: `BorderRadius.circular(14)` (`login_screen.dart`, `register_screen.dart`, `edit_profile_screen.dart`).
- **State**:
  - `default / enabled`: border `AppColors.inputBorder`.
  - `focused`: border `AppColors.primaryBrown`.
  - `error` & `focusedError`: border `AppColors.errorText` (`login_screen.dart`, `register_screen.dart`). (Di `edit_profile_screen.dart`, `errorBorder` & `focusedErrorBorder` eksplisit: `tidak ditemukan`).
  - `obscureText toggle`: ikon mata `Icons.visibility_outlined` / `Icons.visibility_off_outlined` pada field kata sandi.
  - `readOnly` / `onTap`: didukung pada `edit_profile_screen.dart:349-357`.
  - `disabled` eksplisit (`disabledBorder`): `tidak ditemukan`.

### 2.2 Recovery & Modal Input (`TextField`)
Dipakai di `forgot_password_screen.dart:241-288`, `reset_password_screen.dart:236-432`, `login_error_screen.dart:207-315`, `security_screen.dart:117-208`, `add_transaction_screen.dart:1136-1158`, `adjust_balance_bottom_sheet.dart:137-159`, `budget_screen.dart:759-795`.
- **Ukuran**: `contentPadding`: `EdgeInsets.symmetric(vertical: 14)` (`forgot_password_screen.dart`, `reset_password_screen.dart`) atau `EdgeInsets.symmetric(horizontal: 16, vertical: 14)` (`security_screen.dart`, `budget_screen.dart`); `prefixIcon` `size: 20`.
- **Warna**:
  - `fillColor`: `Colors.white` (`forgot_password_screen.dart`, `reset_password_screen.dart`, `login_error_screen.dart`, `budget_screen.dart`), `AppColors.inputBg` (`#FAF8F5`, `security_screen.dart`, `add_transaction_screen.dart`, `adjust_balance_bottom_sheet.dart`).
  - Border default/enabled: `AppColors.inputBorder` (`#EFE8E0`) atau `#E5DDD5` (`add_transaction_screen.dart:1147`, `adjust_balance_bottom_sheet.dart:148`, `budget_screen.dart:780`); di `login_error_screen.dart` memakai `AppColors.errorText` (`#D32F2F`).
  - Border focused: `AppColors.primaryBrown` (`#592314`) atau `#4A2518` (`budget_screen.dart:788`).
- **Font**: Family `Plus Jakarta Sans`, `fontSize: 13` (`forgot_password_screen.dart`, `reset_password_screen.dart`, `budget_screen.dart`), `fontSize: 16` (`add_transaction_screen.dart:1136`, `adjust_balance_bottom_sheet.dart:137`), atau `hintStyle fontSize: 13` & label `fontSize: 12, FontWeight.bold` (`security_screen.dart:114, 122`); `fontWeight: FontWeight.w500` (`reset_password_screen.dart:392`).
- **Radius**: `BorderRadius.circular(12)` (`forgot_password_screen.dart`, `reset_password_screen.dart`, `login_error_screen.dart`, `add_transaction_screen.dart:1136`, `adjust_balance_bottom_sheet.dart:137`), `BorderRadius.circular(14)` (`budget_screen.dart:759`), `BorderRadius.circular(16)` (`security_screen.dart:127`).
- **State**:
  - `default / enabled`, `focused`, dan `error` (`login_error_screen.dart` / `emailValid` suffix check di `forgot_password_screen.dart:254-266`).
  - `disabled` eksplisit (`disabledBorder`): `tidak ditemukan`.

### 2.3 OTP 6-Digit Box (`otp_verification_screen.dart:477-518`)
- **Ukuran**: `width: 44`, `height: 52`, `maxLength: 1`, `textAlign: TextAlign.center`.
- **Warna**: Background `AppColors.inputBg` (`#FAF8F5`); border default `AppColors.inputBorder` (`#EFE8E0`, `width: 1`); border fokus `AppColors.primaryBrown` (`#592314`, `width: 1.5`); teks `AppColors.textDark` (`#221F1F`).
- **Font**: Family `Plus Jakarta Sans`, `fontSize: 18`, `fontWeight: FontWeight.bold`.
- **Radius**: `BorderRadius.circular(12)`.
- **State**:
  - `default`: border `AppColors.inputBorder`, `width: 1`.
  - `focused` (`_focusNodes[index].hasFocus`): border `AppColors.primaryBrown`, `width: 1.5`.
  - `error` / `disabled` pada kotak OTP: `tidak ditemukan`.

### 2.4 Nominal / Amount Input (`add_goal_funds_screen.dart:468-492`, `add_transaction_screen.dart:234-257`, `adjust_balance_bottom_sheet.dart:682`, `budget_screen.dart:414`)
- **Ukuran**: `isDense: true`; `add_transaction_screen.dart` `contentPadding: EdgeInsets.zero`, `adjust_balance_bottom_sheet.dart` `EdgeInsets.symmetric(vertical: 8)`. Wrapper `add_transaction_screen.dart:220` menggunakan `BorderRadius.circular(16)` dengan `bg: #FAF8F5`.
- **Warna**: Border internal `InputBorder.none` (mengikuti container pembungkus); teks `#3E2723` (`add_goal_funds_screen.dart:479`) atau `AppColors.textDark` (`#221F1F`, `add_transaction_screen.dart:254`); hint `#B3B3B3` (`add_goal_funds_screen.dart:486`) atau `AppColors.textDark` (`add_transaction_screen.dart:248`).
- **Font**: Family `Plus Jakarta Sans`:
  - `add_goal_funds_screen.dart:477`: `fontSize: 32`, `fontWeight: FontWeight.w900`.
  - `adjust_balance_bottom_sheet.dart:682` & `budget_screen.dart:414`: `fontSize: 24`.
  - `add_transaction_screen.dart:252`: `fontSize: 18`, `fontWeight: FontWeight.bold`.
- **Radius**: `InputBorder.none` pada `TextField`; wrapper container `BorderRadius.circular(16)` (`add_transaction_screen.dart:221`, `budget_screen.dart:414`).
- **State**: `default`, `typing` (trigger formatter `ThousandsSeparatorInputFormatter` + clear button muncul jika `_amount > 0` di `add_goal_funds_screen.dart:493`). `focused`/`error`/`disabled` border: `tidak ditemukan`.

### 2.5 Search, Multiline Note & Chat Input
- **Search Input (`add_transaction_screen.dart:1277-1301`, `help_center_screen.dart:72`, `kelola_kategori_screen.dart:333`)**
  - **Ukuran**: padding wrapper `EdgeInsets.symmetric(horizontal: 16, vertical: 2)` (`add_transaction_screen.dart:1278`); `contentPadding: EdgeInsets.symmetric(vertical: 14)` (`help_center_screen.dart`, `kelola_kategori_screen.dart`).
  - **Warna**: Wrapper `#EBE6DF` (`add_transaction_screen.dart:1280`) atau `fillColor: Colors.white` (`help_center_screen.dart`); hint & ikon `AppColors.textMuted` (`#8C837B`).
  - **Font**: Family `Plus Jakarta Sans`, `fontSize: 14` (`add_transaction_screen.dart:1293`) atau `13` (`help_center_screen.dart`, `kelola_kategori_screen.dart`).
  - **Radius**: `BorderRadius.circular(12)` (`add_transaction_screen.dart:1281`, `kelola_kategori_screen.dart:333`) atau `16` (`help_center_screen.dart:72`).
  - **State**: `default`, live filter `onChanged`. `focused`/`error`/`disabled`: `tidak ditemukan`.
- **Multiline Note Input (`add_goal_funds_screen.dart:797-815`)**
  - **Ukuran**: `maxLength: 100`, `maxLines: 3`, `contentPadding: EdgeInsets.all(16)`.
  - **Warna**: `fillColor: #F8F4F1`, `borderSide: BorderSide.none`, teks `#5A4A42`, hint `#8C827A`.
  - **Font**: Family `Plus Jakarta Sans`, `fontSize: 13`.
  - **Radius**: `BorderRadius.circular(12)`.
  - **State**: `default`, counter disembunyikan (`counterText: ''`). `focused`/`error`/`disabled`: `tidak ditemukan`.
- **AI Chat Input (`ai_chat_screen.dart:522-555`)**
  - **Ukuran**: `minHeight: 48`, wrapper padding `EdgeInsets.symmetric(horizontal: 16, vertical: 4)`, `contentPadding: EdgeInsets.symmetric(vertical: 12)`, `minLines: 1`, `maxLines: 4`.
  - **Warna**: Wrapper `#F9F7F5`, border `#F0EAE1`; teks `#2C1A14`; hint `#8C827A`; `TextField` `border/enabledBorder/focusedBorder: InputBorder.none`.
  - **Font**: Family `Plus Jakarta Sans`, teks `fontSize: 13`, hint `fontSize: 12`.
  - **Radius**: `BorderRadius.circular(24)`.
  - **State**: `default` / multiline expand. `focused` border / `error` / `disabled`: `tidak ditemukan`.

### 2.6 Dropdown (`DropdownButtonFormField`, `budget_screen.dart:707-728`)
- **Ukuran**: `contentPadding: EdgeInsets.symmetric(horizontal: 16, ...)`.
- **Warna**: `fillColor: Colors.white`; `enabledBorder` `#E5DDD5`; `focusedBorder` `#4A2518`.
- **Font**: Family `Plus Jakarta Sans`, `fontSize: 13`.
- **Radius**: `BorderRadius.circular(14)`.
- **State**: `default`, `focused`, dropdown menu terbuka. `error`/`disabled`: `tidak ditemukan`.

---

## 3. Card

### 3.1 Dashboard Saldo Card (`dashboard_screen.dart:340-490+`)
- **Ukuran**: `width: double.infinity`, `padding: EdgeInsets.all(20.0)`; watermark huruf `'M'` di pojok kanan bawah (`right: -10, bottom: -20`).
- **Warna**: Gradient linear `topLeft -> bottomRight`: `[AppColors.primary (#592314), AppColors.primary.withValues(alpha: 0.85)]`; watermark `Colors.white.withValues(alpha: 0.05)`; label `'TOTAL SALDO AKTIF'` `Colors.white70`; nominal `Colors.white`; tombol chip `'Lihat Rincian'` `Colors.white.withValues(alpha: 0.2)`; tombol chip `'Tambah'` bg `Colors.white`, teks & ikon `AppColors.primary` (`#592314`); divider `Colors.white24`.
- **Font**: Family `Plus Jakarta Sans`:
  - Label header: `fontSize: 11`, `letterSpacing: 1`, `fontWeight: FontWeight.w600`.
  - Nominal saldo: `fontSize: 24`, `fontWeight: FontWeight.bold`.
  - Watermark `'M'`: `fontSize: 160`, `fontWeight: FontWeight.bold`.
  - Chip `'Lihat Rincian'`: `fontSize: 11`; chip `'Tambah'`: `fontSize: 12`, `fontWeight: FontWeight.bold`.
- **Radius**: Card `BorderRadius.circular(24)`; chip `'Lihat Rincian'` `BorderRadius.circular(12)`; chip `'Tambah'` `BorderRadius.circular(20)`.
- **State**:
  - `visible` (`_hideBalance == false`): menampilkan nominal rupiah penuh.
  - `hidden` (`_hideBalance == true`): menampilkan `'Rp ••••••'` dengan ikon `Icons.visibility_off_outlined`.
  - `disabled` / `loading` card: `tidak ditemukan`.

### 3.2 BalanceCard Widget (`MOBILE/lib/widgets/balance_card.dart:4-104`)
- **Ukuran**: `width: double.infinity`, `padding: EdgeInsets.all(20)`; ikon lingkaran pemasukan/pengeluaran `padding: EdgeInsets.all(8)`, `iconSize: 16`.
- **Warna**: Gradient linear `[Color(0xFF6366F1), Color(0xFF8B5CF6)]`; shadow `Color(0x4D6366F1)` (`blurRadius: 15, offset: Offset(0, 8)`); badge ikon `Color(0x33FFFFFF)`; teks title & label `Colors.white70`, nilai `Colors.white`; ikon `Colors.greenAccent` / `Colors.redAccent`.
- **Font**: Family `Plus Jakarta Sans`:
  - Title (`Total Saldo Akun`): `fontSize: 14`, `fontWeight: FontWeight.w500`.
  - Nominal saldo: `fontSize: 26`, `fontWeight: FontWeight.bold`.
  - Label sub-item: `fontSize: 12`; nominal sub-item: `fontSize: 14`, `fontWeight: FontWeight.w600`.
- **Radius**: `BorderRadius.circular(20)` (card); `BoxShape.circle` (badge ikon).
- **State**: `default` (statis). `loading` / `error` / `interactive` state: `tidak ditemukan`.

### 3.3 Dashboard Insight Card (`dashboard_screen.dart:705-787`)
- **Ukuran**: `padding: EdgeInsets.fromLTRB(16, 14, 16, 6)`; badge ikon `+` `padding: EdgeInsets.all(4)`, `size: 16`; badge `'BARU'` `padding: EdgeInsets.symmetric(horizontal: 8, vertical: 2)`.
- **Warna**: Background `#FFF9F5`; border `#FFE0D0`; ikon badge bg `AppColors.secondary` (`#D95B27`), ikon `Colors.white`; badge `'BARU'` bg `#FFECE0`, teks `AppColors.secondary` (`#D95B27`); judul `AppColors.primary` (`#592314`); body `Colors.black87`; link `'Lihat Solusi AI'` `AppColors.secondary`.
- **Font**: Family `Plus Jakarta Sans`:
  - Judul: `fontSize: 14`, `fontWeight: FontWeight.bold`.
  - Badge `'BARU'`: `fontSize: 10`, `fontWeight: FontWeight.bold`.
  - Isi insight: `fontSize: 12`, `height: 1.4`.
  - CTA `'Lihat Solusi AI'`: `fontSize: 12`, `fontWeight: FontWeight.bold`.
- **Radius**: Card `BorderRadius.circular(20)`; ikon badge & badge `'BARU'` `BorderRadius.circular(8)`.
- **State**: `default` + tappable CTA (`MinTapTarget`) menuju `AiInsightScreen`. `loading`/`error`: `tidak ditemukan`.

### 3.4 Dashboard Goals & Recent Transactions Cards (`dashboard_screen.dart:789-860, 1050-1080`)
- **Ukuran**: Goals card `padding: EdgeInsets.all(16)`; Recent Transactions card `padding: EdgeInsets.fromLTRB(16, 14, 16, 12)`.
- **Warna**: Background `Colors.white`; border `#F0E5D8`; judul `Colors.black87`; label `'Lihat Semua'` `Colors.grey`; ikon `AppColors.secondary` (`#D95B27`); item transaksi icon bg `#FFF0E6` (expense) / `#E8F8F0` (income).
- **Font**: Family `Plus Jakarta Sans`: judul `fontSize: 14`, `fontWeight: FontWeight.bold`; `'Lihat Semua'` `fontSize: 11`.
- **Radius**: `BorderRadius.circular(20)`.
- **State**:
  - `loading` (Goals card): `CircularProgressIndicator(strokeWidth: 2, color: AppColors.primary)` `20x20` di dalam `Padding(12)`.
  - `empty`: container empty state.
  - `populated`: daftar goal / maks 3 transaksi terakhir.

### 3.5 Transaction Summary & Recent Activity Cards
- **Transaction Total Summary Card (`transaction_screen.dart:528-564`)**
  - **Ukuran**: `padding: EdgeInsets.all(16)`.
  - **Warna**: Background `Colors.white`; border `#F0E5D8`; aksen pemasukan `#16A34A`; aksen pengeluaran `#DC2626`; teks label & counter `AppColors.textMuted` (`#8C837B`).
  - **Font**: Family `Plus Jakarta Sans`: label `fontSize: 11`; nominal `fontSize: 15`, `fontWeight: FontWeight.bold`; counter `fontSize: 10`.
  - **Radius**: `BorderRadius.circular(18)`.
  - **State**: `income` vs `expense` variant.
- **RecentActivityTile (`MOBILE/lib/widgets/recent_activity.dart:5-64`)**
  - **Ukuran**: `margin: EdgeInsets.only(bottom: 12)`, `padding: EdgeInsets.all(14)`; badge ikon `padding: EdgeInsets.all(10)`.
  - **Warna**: Background `#1E293B` (dark card); border `Colors.white10`; badge ikon bg `#264CAF50` (income) / `#26F44336` (expense); ikon & nominal `Colors.greenAccent` / `Colors.redAccent`; title `Colors.white`; subtitle `Colors.white54`.
  - **Font**: Family `Plus Jakarta Sans`: title `fontSize: 15`, `fontWeight: FontWeight.w600`; category `fontSize: 12`; amount `fontSize: 14`, `fontWeight: FontWeight.bold`.
  - **Radius**: Card `BorderRadius.circular(16)`; badge ikon `BorderRadius.circular(12)`.
  - **State**: `income` vs `expense`. `hover`/`disabled`/`selected`: `tidak ditemukan`.

### 3.6 Goals, Budget, Laporan, Profile & Notification Cards
- **Draft Goal Card (`goals_screen.dart:563-625`)**
  - **Ukuran**: `margin: EdgeInsets.only(bottom: 16)`; header `padding: EdgeInsets.symmetric(horizontal: 16, vertical: 10)`; body `padding: EdgeInsets.all(16)`.
  - **Warna**: Card `Colors.white`, border `#FDE68A` (`width: 1.5`), shadow `Colors.black.withOpacity(0.04)` (`blurRadius: 10, offset: (0, 4)`); header `#FEF3C7`, teks `#92400E`, ikon `#B45309`.
  - **Font**: Family `Plus Jakarta Sans`: header `fontSize: 10`, `letterSpacing: 1`, `fontWeight: FontWeight.bold`.
  - **Radius**: Card `BorderRadius.circular(24)`; header `BorderRadius.vertical(top: Radius.circular(22))`.
  - **State**: `draft` (aktif bisa dihapus / dilanjutkan).
- **Onboarding/Tutorial Card (`goals_screen.dart:217-265`)**
  - **Ukuran**: `margin: EdgeInsets.only(bottom: 16)`, `padding: EdgeInsets.all(14)`.
  - **Warna**: Background `#FFF7ED`, border `#FED7AA`, badge ikon `#F97316`, judul & close icon `#9A3412`.
  - **Font**: Family `Plus Jakarta Sans`: judul `fontSize: 12`, `fontWeight: FontWeight.bold`.
  - **Radius**: `BorderRadius.circular(16)`.
  - **State**: `visible` / `dismissed` (`_showTutorial`).
- **Budget Preview & Banner Cards (`budget_screen.dart:1364-1443, 1535-1620`)**
  - **Ukuran**: Preview card `padding: EdgeInsets.all(14)`, icon box `38x38`; status banner `width: double.infinity`, `padding: EdgeInsets.all(16)`.
  - **Warna**: Preview bg `#FDF7F4`, border `#F0E5DF`, teks judul `#2E150D`, muted `#8C827A`, badge over `#FFE5E0` / `#D32F2F`. Banner berubah sesuai state: critical (`#FFF0ED` / border `#FFDDD5` / aksen `#D32F2F`), aman (`#EFFAF3` / border `#D4F2DE` / aksen `#1B8A46`), kosong (`#F7F2ED` / border `#E5DDD5` / aksen `#8A3A23`).
  - **Font**: Family `Plus Jakarta Sans`: judul `fontSize: 13`, `fontWeight: FontWeight.bold`; subtitle `fontSize: 11`; badge `fontSize: 10`, `fontWeight: FontWeight.bold`.
  - **Radius**: Preview `BorderRadius.circular(16)`, icon box `BorderRadius.circular(10)`, badge `BorderRadius.circular(8)`.
  - **State**: `normal/aman`, `over-budget/critical`, `empty`.
- **Laporan Summary & Message Cards (`laporan_screen.dart:252-320`)**
  - **Ukuran**: `width: double.infinity`; Summary card `padding: EdgeInsets.all(20)`; Message card `padding: EdgeInsets.all(24)`.
  - **Warna**: Summary bg `AppColors.primaryBrown` (`#592314`), label `Colors.white70`, pemasukan `Colors.greenAccent`, pengeluaran `#FFA726`, total negatif `#FF7A68`, divider `Colors.white24`. Message card bg `Colors.white`, border `AppColors.inputBorder` (`#EFE8E0`), ikon & teks `AppColors.textMuted`.
  - **Font**: Family `Plus Jakarta Sans`: header `fontSize: 10`, `fontWeight: FontWeight.bold`, `letterSpacing: 1`; label `fontSize: 12`; nominal `fontSize: 13` (`bold: 16`), `fontWeight: FontWeight.bold`; message `fontSize: 12`, `height: 1.4`.
  - **Radius**: Summary `BorderRadius.circular(22)`; Message `BorderRadius.circular(20)`.
  - **State**: Summary (`net >= 0` vs `net < 0`); Message (`error` vs `empty`).
- **Profile Menu Card (`profile_screen.dart:217-273`)**
  - **Ukuran**: `width: cardWidth` (responsif dari layout `Wrap` `spacing: 16, runSpacing: 16`), `padding: EdgeInsets.symmetric(vertical: 20, horizontal: 8)`; lingkaran ikon `padding: EdgeInsets.all(12)`, `Icon(size: 20)`.
  - **Warna**: Background `Colors.white`; shadow `Colors.black.withValues(alpha: 0.03)` (`blurRadius: 10, offset: (0, 4)`); lingkaran ikon `AppColors.background` (`#FAF6F0`); ikon & teks title `AppColors.primaryBrown` (`#592314`); ripple `splashColor: AppColors.primaryBrown.withValues(alpha: 0.1)`, `highlightColor: AppColors.primaryBrown.withValues(alpha: 0.05)`.
  - **Font**: Family `Plus Jakarta Sans`, title `fontSize: 11`, `fontWeight: FontWeight.w600`. `letterSpacing` & `height`: `tidak ditemukan`.
  - **Radius**: `BorderRadius.circular(20)` (card & `InkWell`), `BoxShape.circle` (lingkaran ikon).
  - **State**: `default`, `pressed/splash` (`splashColor` & `highlightColor` di `InkWell`). `disabled` / `selected`: `tidak ditemukan`.
- **Notification Item Card (`notification_screen.dart:183-268`)**
  - **Ukuran**: `padding: EdgeInsets.all(16)`; badge ikon `padding: EdgeInsets.all(10)`, `Icon(size: 22)`; titik indikator belum dibaca `8x8`.
  - **Warna**:
    - `read` (`isRead == true`): background `Colors.white`, border `#F0EAE1`, body `#8C827A`.
    - `unread` (`isRead == false`): background `#FDF3F0`, border `Color(0xFF8C381E).withOpacity(0.3)`, body `#2C1A14`, dot & badge `'Belum dibaca'` `#8C381E`.
    - Judul `#2C1A14`, timestamp `#8C827A`, lingkaran ikon `(item['color']).withOpacity(0.12)`.
  - **Font**: Family `Plus Jakarta Sans`: judul `fontSize: 13`, `fontWeight: isRead ? FontWeight.w600 : FontWeight.bold`; timestamp `fontSize: 10`; body `fontSize: 12`, `height: 1.4`; badge `'Belum dibaca'` `fontSize: 10`, `fontWeight: FontWeight.bold`.
  - **Radius**: Card `BorderRadius.circular(20)`; badge ikon & dot `BoxShape.circle`.
  - **State**: `unread` (`!isRead`) vs `read` (`isRead`), tap menandai sudah dibaca (`_markOneAsRead`). `disabled` / `hover`: `tidak ditemukan`.

---

## 4. Bottom Navigation (`MainNavigationWrapper`)

Sumber: `MOBILE/lib/navigation/main_navigation.dart:44-108`

- **Struktur**: `Scaffold.bottomNavigationBar` membungkus `BottomNavigationBar` di dalam `Container`. Memiliki 5 item:
  1. `Dashboard` (`Icons.home_rounded`)
  2. `Transaksi` (`Icons.receipt_long_rounded`)
  3. Tombol tengah Tambah Transaksi (`Icons.add`, `label: ''`)
  4. `Laporan` (`Icons.bar_chart_rounded`)
  5. `Profil` (`Icons.person_outline_rounded`)
- **Ukuran**:
  - Tinggi `BottomNavigationBar`: `tidak ditemukan` (menggunakan tinggi default Material `BottomNavigationBar`).
  - `type`: `BottomNavigationBarType.fixed`.
  - Tombol tengah (`index == 2`): `Container` dengan `padding: EdgeInsets.all(9)`, `Icon(Icons.add, size: 20)`.
  - Ukuran ikon tab reguler (`0, 1, 3, 4`): `tidak ditemukan` (menggunakan default `BottomNavigationBar`, umumnya 24 dp di Material).
- **Warna**:
  - Background `Container` & `BottomNavigationBar`: `Colors.white` (`#FFFFFF`).
  - `BoxShadow` pada `Container`: `color: Colors.black.withOpacity(0.05)`, `blurRadius: 10`, `offset: Offset(0, -2)`.
  - `selectedItemColor`: `Color(0xFF5E2B16)`.
  - `unselectedItemColor`: `Colors.grey.shade400`.
  - Tombol tengah (`index == 2`): lingkaran `Color(0xFF5E2B16)`, ikon `Colors.white`.
- **Font**:
  - Family: `Plus Jakarta Sans` (dari `AppTheme.lightTheme`).
  - `selectedFontSize`: `10`.
  - `unselectedFontSize`: `10`.
  - `fontWeight` / `letterSpacing` / `height` khusus item bottom nav: `tidak ditemukan`.
- **Radius**:
  - `Container` & `BottomNavigationBar`: `tidak ditemukan` (tidak ada `borderRadius` pada bar, sudut siku default).
  - Tombol tengah (`index == 2`): `BoxShape.circle` (lingkaran penuh).
- **State**:
  - `selected` (`_currentIndex == idx`, untuk index `0, 1, 3, 4`): warna ikon & label `#5E2B16`, ukuran font `10`.
  - `unselected` (`_currentIndex != idx`): warna ikon & label `Colors.grey.shade400`, ukuran font `10`.
  - `tap` pada `index == 2`: tidak mengubah `_currentIndex` secara langsung; memanggil `_goToAddTransaction(context)` (membuka `AddTransactionScreen`), dan jika kembali membawa hasil non-null, mengarahkan ke tab Transaksi (`_currentIndex = 1`).
  - `disabled` / `hover` / `badge`: `tidak ditemukan`.
