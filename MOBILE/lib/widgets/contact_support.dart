import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import '../utils/theme.dart';
import 'accessible_touch.dart';

const String supportEmail = 'moneymate365@gmail.com';

/// Membuat URI mailto ke CS MoneyMate dengan subjek dan isi yang sudah terisi.
Uri buildSupportMailUri({
  String topic = 'Bantuan Aplikasi',
  String? extraBody,
}) {
  final subject = '[MoneyMate] $topic';
  final body = StringBuffer()
    ..writeln('Halo CS MoneyMate,')
    ..writeln()
    ..writeln('Saya butuh bantuan terkait: $topic.')
    ..writeln()
    ..writeln('Nama akun/email terdaftar: ')
    ..writeln('Kendala: ');

  if (extraBody != null && extraBody.trim().isNotEmpty) {
    body
      ..writeln()
      ..writeln(extraBody.trim());
  }

  body
    ..writeln()
    ..writeln('(Mohon jangan kirim kata sandi Anda.)')
    ..writeln()
    ..writeln('Terima kasih.');

  return Uri.parse(
    'mailto:$supportEmail'
    '?subject=${Uri.encodeComponent(subject)}'
    '&body=${Uri.encodeComponent(body.toString())}',
  );
}

/// Membuka aplikasi email untuk menghubungi CS. Jika tidak ada aplikasi email,
/// alamat CS disalin ke clipboard dan pengguna diberi tahu.
Future<void> contactSupport(
  BuildContext context, {
  String topic = 'Bantuan Aplikasi',
  String? extraBody,
}) async {
  final uri = buildSupportMailUri(topic: topic, extraBody: extraBody);

  bool launched = false;
  try {
    launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
  } catch (_) {
    launched = false;
  }

  if (launched || !context.mounted) return;

  await Clipboard.setData(const ClipboardData(text: supportEmail));
  if (!context.mounted) return;
  ScaffoldMessenger.of(context).showSnackBar(
    SnackBar(
      content: Text(
        'Tidak ada aplikasi email. Alamat $supportEmail sudah disalin.',
      ),
      behavior: SnackBarBehavior.floating,
    ),
  );
}

/// Tautan bantuan inline: "Butuh bantuan? Hubungi CS MoneyMate".
class SupportEmailLink extends StatelessWidget {
  final String prefix;
  final String linkText;
  final String topic;
  final double fontSize;
  final Color? prefixColor;
  final Color? linkColor;

  const SupportEmailLink({
    super.key,
    required this.prefix,
    this.linkText = 'Hubungi CS MoneyMate',
    this.topic = 'Bantuan Aplikasi',
    this.fontSize = 12,
    this.prefixColor,
    this.linkColor,
  });

  @override
  Widget build(BuildContext context) {
    return Wrap(
      alignment: WrapAlignment.center,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        Text(
          prefix,
          style: TextStyle(
            fontSize: fontSize,
            color: prefixColor ?? AppColors.textMuted,
          ),
        ),
        MinTapTarget(
          tooltip: 'Email CS MoneyMate',
          onTap: () => contactSupport(context, topic: topic),
          child: Text(
            linkText,
            style: TextStyle(
              fontSize: fontSize,
              color: linkColor ?? AppColors.accentOrange,
              fontWeight: FontWeight.bold,
            ),
          ),
        ),
      ],
    );
  }
}
