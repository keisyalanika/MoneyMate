import 'package:flutter_test/flutter_test.dart';
import 'package:moneymate_mobile/widgets/contact_support.dart';

void main() {
  test('buildSupportMailUri mengarah ke email CS dengan subjek dan isi', () {
    final uri = buildSupportMailUri(topic: 'Bantuan Reset Kata Sandi');

    expect(uri.scheme, 'mailto');
    expect(uri.path, supportEmail);
    expect(
      uri.queryParameters['subject'],
      '[MoneyMate] Bantuan Reset Kata Sandi',
    );

    final body = uri.queryParameters['body'] ?? '';
    expect(body, contains('Bantuan Reset Kata Sandi'));
    expect(body, contains('jangan kirim kata sandi'));
  });

  test('extraBody disertakan ke isi email', () {
    final uri = buildSupportMailUri(
      topic: 'Bantuan Akun',
      extraBody: 'Saya butuh bantuan tambahan.',
    );

    expect(
      uri.queryParameters['body'],
      contains('Saya butuh bantuan tambahan.'),
    );
  });
}
