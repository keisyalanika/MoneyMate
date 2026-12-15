import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_native_splash/flutter_native_splash.dart';
import 'package:provider/provider.dart';
import 'navigation/app_router.dart';
import 'navigation/navigator_key.dart';
import 'services/api_service.dart';
import 'services/auth_provider.dart';
import 'services/database_service.dart';
import 'services/preferences_service.dart';
import 'services/offline_first_service.dart';
import 'services/notification_service.dart';
import 'providers/data_provider.dart';
import 'providers/user_provider.dart';
import 'utils/theme.dart';

import 'package:intl/date_symbol_data_local.dart';

void main() async {
  WidgetsBinding widgetsBinding = WidgetsFlutterBinding.ensureInitialized();
  FlutterNativeSplash.preserve(widgetsBinding: widgetsBinding);

  await initializeDateFormatting('id_ID', null);

  // Pilih host backend yang bisa dijangkau (emulator vs HP fisik).
  await ApiService.initialize();

  // Inisialisasi push notification lokal
  await NotificationService.instance.init();

  // Inisialisasi service-service penyimpanan lokal
  final db = AppDatabase();
  final prefs = await PreferencesService.getInstance();
  final offlineService = OfflineFirstService(db, prefs);

  // Pulihkan sesi login yang tersimpan sebelum UI pertama kali tampil
  final authProvider = AuthProvider();
  await authProvider.initialize();

  // Inisialisasi push notification remote (FCM) dan sinkronkan token ke backend
  // bila pengguna sudah login. Dilewati aman jika Firebase belum dikonfigurasi.
  await NotificationService.instance.initFcm();

  // Pantau notifikasi server (admin, login perangkat baru) agar ikut tampil
  // di notification center perangkat.
  if (authProvider.isLoggedIn) {
    unawaited(NotificationService.instance.startNotificationPolling());
  }

  runApp(
    MultiProvider(
      providers: [
        // Auth Provider (Login/Register)
        ChangeNotifierProvider.value(value: authProvider),

        // User Provider (Drift Stream untuk data pengguna)
        ChangeNotifierProvider(create: (_) => UserProvider(db)),

        // Data Provider (Orchestrator utama offline-first)
        ChangeNotifierProvider(
          create: (_) => DataProvider(
            db: db,
            offlineService: offlineService,
            prefs: prefs,
          ),
        ),
      ],
      child: const MoneyMateApp(),
    ),
  );
}

class MoneyMateApp extends StatelessWidget {
  const MoneyMateApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'MoneyMate',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      navigatorKey: appNavigatorKey,
      scaffoldMessengerKey: appScaffoldMessengerKey,
      initialRoute: AppRouter.splash,
      onGenerateRoute: AppRouter.generateRoute,
    );
  }
}
