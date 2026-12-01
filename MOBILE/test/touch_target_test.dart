import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import 'package:moneymate_mobile/main.dart';
import 'package:moneymate_mobile/services/auth_provider.dart';
import 'package:moneymate_mobile/widgets/accessible_touch.dart';

Widget _wrap(Widget child) {
  return MaterialApp(home: Scaffold(body: Center(child: child)));
}

void main() {
  setUpAll(() {
    GoogleFonts.config.allowRuntimeFetching = false;
  });

  testWidgets('MinTapTarget menjamin area sentuh minimal 44x44', (tester) async {
    await tester.pumpWidget(_wrap(
      MinTapTarget(
        tooltip: 'Uji',
        onTap: () {},
        child: const Icon(Icons.close, size: 16),
      ),
    ));

    final size = tester.getSize(find.byType(MinTapTarget));
    expect(size.width, greaterThanOrEqualTo(kMinTouchTarget));
    expect(size.height, greaterThanOrEqualTo(kMinTouchTarget));
  });

  testWidgets('AccessibleIconButton menjamin area sentuh minimal 44x44',
      (tester) async {
    await tester.pumpWidget(_wrap(
      AccessibleIconButton(
        icon: Icons.notifications_none,
        tooltip: 'Notifikasi',
        onPressed: () {},
      ),
    ));

    final size = tester.getSize(find.byType(AccessibleIconButton));
    expect(size.width, greaterThanOrEqualTo(kMinTouchTarget));
    expect(size.height, greaterThanOrEqualTo(kMinTouchTarget));
  });

  testWidgets('target sentuh LoginScreen memenuhi standar 44dp', (tester) async {
    await tester.pumpWidget(
      MultiProvider(
        providers: [
          ChangeNotifierProvider(create: (_) => AuthProvider()),
        ],
        child: const MoneyMateApp(),
      ),
    );
    await tester.pump(const Duration(seconds: 3));
    await tester.pumpAndSettle();

    final lupaSize = tester.getSize(
      find.widgetWithText(TextButton, 'Lupa kata sandi?'),
    );
    expect(lupaSize.height, greaterThanOrEqualTo(kMinTouchTarget));

    final daftarTarget = find.ancestor(
      of: find.text('Daftar sekarang'),
      matching: find.byType(MinTapTarget),
    );
    final daftarSize = tester.getSize(daftarTarget);
    expect(daftarSize.width, greaterThanOrEqualTo(kMinTouchTarget));
    expect(daftarSize.height, greaterThanOrEqualTo(kMinTouchTarget));

    for (final element in find.byType(IconButton).evaluate()) {
      final size = tester.getSize(find.byWidget(element.widget));
      expect(size.height, greaterThanOrEqualTo(kMinTouchTarget),
          reason: 'IconButton harus minimal 44dp');
    }
  });
}
