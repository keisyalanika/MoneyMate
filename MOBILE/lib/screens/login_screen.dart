import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../navigation/app_router.dart';
import '../services/auth_provider.dart';
import '../utils/theme.dart';
import '../widgets/accessible_touch.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  static const MethodChannel _appInfoChannel = MethodChannel('moneymate/app_info');

  /// Google Sign-In hanya ditampilkan jika diaktifkan saat build:
  /// --dart-define=ENABLE_GOOGLE_SIGN_IN=true
  static const bool _googleSignInEnabled =
      bool.fromEnvironment('ENABLE_GOOGLE_SIGN_IN', defaultValue: true);

  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();

  bool _obscurePassword = true;
  bool _isLoading = false;
  bool _isGoogleLoading = false;
  String? _errorMessage;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }


  Future<void> _handleLogin() async {
    // Tutup keyboard
    FocusScope.of(context).unfocus();

    // 1. Validasi Form
    if (!_formKey.currentState!.validate()) {
      return;
    }

    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    final result = await authProvider.login(
      _emailController.text.trim(),
      _passwordController.text,
    );

    if (!mounted) return;

    setState(() {
      _isLoading = false;
    });

    if (result['success'] == true) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(result['message'] ?? 'Login berhasil!'),
          backgroundColor: AppColors.greenAccent,
          duration: const Duration(seconds: 2),
        ),
      );
      Navigator.pushReplacementNamed(context, AppRouter.mainNav);
    } else {
      setState(() {
        _errorMessage = result['message'] ?? 'Login gagal. Periksa kembali email dan kata sandi.';
      });
    }
  }

  Future<void> _handleGoogleLogin() async {
    FocusScope.of(context).unfocus();

    setState(() {
      _isGoogleLoading = true;
      _errorMessage = null;
    });

    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    final result = await authProvider.loginWithGoogle();

    if (!mounted) return;

    setState(() {
      _isGoogleLoading = false;
    });

    if (result['success'] == true) {
      final isNew = result['isNewUser'] == true;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            isNew
                ? 'Selamat datang di MoneyMate! Akun Google berhasil didaftarkan.'
                : (result['message'] ?? 'Selamat datang kembali!'),
          ),
          backgroundColor: AppColors.greenAccent,
          duration: const Duration(seconds: 3),
        ),
      );
      Navigator.pushReplacementNamed(context, AppRouter.mainNav);
    } else if (result['cancelled'] == true) {
      // User membatalkan dialog akun Google
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Login dengan Google dibatalkan.'),
          duration: Duration(seconds: 2),
        ),
      );
    } else {
      final message = result['message'] ?? 'Gagal masuk dengan akun Google.';
      setState(() {
        _errorMessage = message;
      });
      if (message.toString().contains('Login Google gagal') ||
          message.toString().contains('ApiException: 10')) {
        await _showGoogleConfigHelp();
      }
    }
  }

  Future<void> _showGoogleConfigHelp() async {
    String packageName = '-';
    String sha1 = '-';
    try {
      final info = await _appInfoChannel.invokeMapMethod<String, dynamic>('signingInfo');
      if (info != null) {
        packageName = info['packageName']?.toString() ?? '-';
        sha1 = info['sha1']?.toString() ?? '-';
      }
    } catch (_) {}

    if (!mounted) return;

    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: const Row(
          children: [
            Icon(Icons.gpp_maybe_outlined, color: Color(0xFFDC2626), size: 24),
            SizedBox(width: 8),
            Expanded(
              child: Text(
                'Google Sign-In Belum Terdaftar',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
              ),
            ),
          ],
        ),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Daftarkan OAuth Client ID Android di Google Cloud Console dengan data berikut:',
                style: TextStyle(fontSize: 12, height: 1.4),
              ),
              const SizedBox(height: 12),
              _buildSigningInfoRow('Package name', packageName),
              const SizedBox(height: 8),
              _buildSigningInfoRow('SHA-1', sha1),
              const SizedBox(height: 12),
              const Text(
                'Google Cloud Console → APIs & Services → Credentials → Create Credentials → OAuth client ID → Android. '
                'Pastikan dibuat di project yang sama dengan Web Client ID aplikasi, lalu tunggu 5–10 menit.',
                style: TextStyle(fontSize: 11, color: Color(0xFF6B4E44), height: 1.4),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Tutup', style: TextStyle(color: Color(0xFF8C381E))),
          ),
        ],
      ),
    );
  }

  Widget _buildSigningInfoRow(String label, String value) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(fontSize: 10, color: Color(0xFF8C827A), fontWeight: FontWeight.bold),
        ),
        Row(
          children: [
            Expanded(
              child: SelectableText(
                value,
                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
              ),
            ),
            IconButton(
              tooltip: 'Salin $label',
              icon: const Icon(Icons.copy_rounded, size: 16),
              onPressed: () {
                Clipboard.setData(ClipboardData(text: value));
              },
            ),
          ],
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            const SizedBox(height: 20),
            // Logo Top Section
            Container(
              width: 58,
              height: 58,
              decoration: BoxDecoration(
                color: AppColors.primaryBrown,
                borderRadius: BorderRadius.circular(18),
              ),
              child: const Center(
                child: Text(
                  'M',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 28,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
            ),
            const SizedBox(height: 10),
            const Text(
              'MoneyMate',
              style: TextStyle(
                  fontSize: 22,
                  fontWeight: FontWeight.bold,
                  color: AppColors.primaryBrown),
            ),
            const SizedBox(height: 4),
            const Text.rich(
              TextSpan(
                style: TextStyle(fontSize: 13, color: AppColors.textMuted),
                children: [
                  TextSpan(text: 'Kelola keuanganmu, '),
                  TextSpan(
                    text: 'raih masa depanmu.',
                    style: TextStyle(
                        color: AppColors.accentOrange,
                        fontWeight: FontWeight.w600),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),

            // White Curved Bottom Sheet Container
            Expanded(
              child: Container(
                width: double.infinity,
                decoration: const BoxDecoration(
                  color: AppColors.cardWhite,
                  borderRadius: BorderRadius.vertical(top: Radius.circular(32)),
                ),
                child: SingleChildScrollView(
                  padding: const EdgeInsets.symmetric(horizontal: 24.0, vertical: 20.0),
                  child: Form(
                    key: _formKey,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Row(
                          children: [
                            Text(
                              'Selamat datang kembali ',
                              style: TextStyle(
                                  fontSize: 19,
                                  fontWeight: FontWeight.bold,
                                  color: AppColors.textDark),
                            ),
                            Text('👋', style: TextStyle(fontSize: 19)),
                          ],
                        ),
                        const SizedBox(height: 4),
                        const Text(
                          'Masuk untuk melanjutkan ke akunmu',
                          style:
                              TextStyle(fontSize: 12, color: AppColors.textMuted),
                        ),
                        const SizedBox(height: 16),


                        // Error Banner
                        if (_errorMessage != null) ...[
                          const SizedBox(height: 14),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                            decoration: BoxDecoration(
                              color: AppColors.errorBg,
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: const Color(0xFFFECACA)),
                            ),
                            child: Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Icon(Icons.error_outline, color: AppColors.errorText, size: 18),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: Text(
                                    _errorMessage!,
                                    style: const TextStyle(color: AppColors.errorText, fontSize: 12, fontWeight: FontWeight.w500),
                                  ),
                                ),
                                MinTapTarget(
                                  tooltip: 'Tutup pesan error',
                                  onTap: () => setState(() => _errorMessage = null),
                                  child: const Icon(Icons.close, color: AppColors.errorText, size: 16),
                                ),
                              ],
                            ),
                          ),
                        ],

                        const SizedBox(height: 16),
                        _buildLabel('Email'),
                        TextFormField(
                          controller: _emailController,
                          keyboardType: TextInputType.emailAddress,
                          autovalidateMode: AutovalidateMode.onUserInteraction,
                          validator: (value) {
                            if (value == null || value.trim().isEmpty) {
                              return 'Email wajib diisi';
                            }
                            final emailRegex = RegExp(r'^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$');
                            if (!emailRegex.hasMatch(value.trim())) {
                              return 'Format email tidak valid (contoh: user@gmail.com)';
                            }
                            return null;
                          },
                          decoration: InputDecoration(
                            hintText: 'Masukkan email kamu',
                            hintStyle: const TextStyle(fontSize: 13, color: AppColors.textMuted),
                            prefixIcon: const Icon(Icons.email_outlined, size: 20, color: AppColors.textMuted),
                            filled: true,
                            fillColor: AppColors.inputBg,
                            contentPadding: const EdgeInsets.symmetric(vertical: 14, horizontal: 16),
                            enabledBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                                borderSide: const BorderSide(color: AppColors.inputBorder)),
                            focusedBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                                borderSide: const BorderSide(color: AppColors.primaryBrown)),
                            errorBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                                borderSide: const BorderSide(color: AppColors.errorText)),
                            focusedErrorBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                                borderSide: const BorderSide(color: AppColors.errorText, width: 1.5)),
                          ),
                        ),

                        const SizedBox(height: 14),
                        _buildLabel('Kata Sandi'),
                        TextFormField(
                          controller: _passwordController,
                          obscureText: _obscurePassword,
                          autovalidateMode: AutovalidateMode.onUserInteraction,
                          validator: (value) {
                            if (value == null || value.isEmpty) {
                              return 'Kata sandi wajib diisi';
                            }
                            if (value.length < 6) {
                              return 'Kata sandi minimal 6 karakter';
                            }
                            return null;
                          },
                          decoration: InputDecoration(
                            hintText: 'Masukkan kata sandi',
                            hintStyle: const TextStyle(fontSize: 13, color: AppColors.textMuted),
                            prefixIcon: const Icon(Icons.lock_outline, size: 20, color: AppColors.textMuted),
                            suffixIcon: IconButton(
                              tooltip: 'Tampilkan atau sembunyikan kata sandi',
                              icon: Icon(
                                  _obscurePassword
                                      ? Icons.visibility_outlined
                                      : Icons.visibility_off_outlined,
                                  size: 20,
                                  color: AppColors.textMuted),
                              onPressed: () =>
                                  setState(() => _obscurePassword = !_obscurePassword),
                            ),
                            filled: true,
                            fillColor: AppColors.inputBg,
                            contentPadding: const EdgeInsets.symmetric(vertical: 14, horizontal: 16),
                            enabledBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                                borderSide: const BorderSide(color: AppColors.inputBorder)),
                            focusedBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                                borderSide: const BorderSide(color: AppColors.primaryBrown)),
                            errorBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                                borderSide: const BorderSide(color: AppColors.errorText)),
                            focusedErrorBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                                borderSide: const BorderSide(color: AppColors.errorText, width: 1.5)),
                          ),
                        ),

                        Align(
                          alignment: Alignment.centerRight,
                          child: TextButton(
                            onPressed: () => Navigator.pushNamed(
                                context, AppRouter.forgotPassword),
                            style: accessibleTextButtonStyle(
                                foregroundColor: AppColors.accentOrange),
                            child: const Text(
                              'Lupa kata sandi?',
                              style: TextStyle(
                                  color: AppColors.accentOrange,
                                  fontSize: 12,
                                  fontWeight: FontWeight.w600),
                            ),
                          ),
                        ),
                        const SizedBox(height: 10),

                        // Tombol Masuk
                        SizedBox(
                          width: double.infinity,
                          height: 50,
                          child: ElevatedButton(
                            style: ElevatedButton.styleFrom(
                              backgroundColor: AppColors.primaryBrown,
                              shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(16)),
                              elevation: 0,
                            ),
                            onPressed: _isLoading ? null : _handleLogin,
                            child: _isLoading
                                ? const SizedBox(
                                    width: 22,
                                    height: 22,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2.5,
                                      valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                                    ),
                                  )
                                : const Text('Masuk',
                                    style: TextStyle(
                                        color: Colors.white,
                                        fontWeight: FontWeight.bold,
                                        fontSize: 15)),
                          ),
                        ),
                        const SizedBox(height: 18),

                        // Divider + tombol Google hanya tampil bila diaktifkan saat build.
                        if (_googleSignInEnabled) ...[
                          const Row(
                            children: [
                              Expanded(child: Divider(color: AppColors.inputBorder)),
                              Padding(
                                padding: EdgeInsets.symmetric(horizontal: 12),
                                child: Text(
                                  'atau masuk dengan',
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: AppColors.textMuted,
                                  ),
                                ),
                              ),
                              Expanded(child: Divider(color: AppColors.inputBorder)),
                            ],
                          ),
                          const SizedBox(height: 16),

                          // Tombol Masuk dengan Google
                          SizedBox(
                            width: double.infinity,
                            height: 50,
                            child: OutlinedButton(
                              style: OutlinedButton.styleFrom(
                                backgroundColor: Colors.white,
                                side: const BorderSide(color: AppColors.inputBorder),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(16),
                                ),
                                elevation: 0,
                              ),
                              onPressed: (_isLoading || _isGoogleLoading)
                                  ? null
                                  : _handleGoogleLogin,
                              child: _isGoogleLoading
                                  ? const SizedBox(
                                      width: 22,
                                      height: 22,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2.5,
                                        valueColor: AlwaysStoppedAnimation<Color>(
                                            AppColors.primaryBrown),
                                      ),
                                    )
                                  : Row(
                                      mainAxisAlignment: MainAxisAlignment.center,
                                      children: [
                                        Image.asset(
                                          'assets/google_logo.png',
                                          width: 20,
                                          height: 20,
                                          errorBuilder: (_, __, ___) => const Icon(
                                            Icons.g_mobiledata,
                                            size: 26,
                                            color: Color(0xFF4285F4),
                                          ),
                                        ),
                                        const SizedBox(width: 12),
                                        const Text(
                                          'Lanjutkan dengan Google',
                                          style: TextStyle(
                                            color: AppColors.textDark,
                                            fontWeight: FontWeight.w600,
                                            fontSize: 14,
                                          ),
                                        ),
                                      ],
                                    ),
                            ),
                          ),
                          const SizedBox(height: 20),
                        ],

                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            const Text('Belum punya akun? ',
                                style: TextStyle(
                                    fontSize: 12, color: AppColors.textMuted)),
                            MinTapTarget(
                              tooltip: 'Daftar sekarang',
                              onTap: () => Navigator.pushNamed(
                                  context, AppRouter.register),
                              child: const Text(
                                'Daftar sekarang',
                                style: TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.bold,
                                    color: AppColors.accentOrange),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildLabel(String title) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Text(title,
          style: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: AppColors.textDark)),
    );
  }
}

