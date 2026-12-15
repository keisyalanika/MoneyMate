import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'dart:async';
import 'package:timezone/data/latest_all.dart' as tz;
import 'package:timezone/timezone.dart' as tz;

import '../firebase_options.dart';
import 'api_service.dart';

/// Handler FCM saat aplikasi di background/terminated.
@pragma('vm:entry-point')
Future<void> firebaseBackgroundHandler(RemoteMessage message) async {
  if (Firebase.apps.isEmpty && DefaultFirebaseOptions.isConfigured) {
    await Firebase.initializeApp(options: DefaultFirebaseOptions.currentPlatform);
  }
  debugPrint('[FCM] Pesan background: ${message.messageId}');
}

/// NotificationService — Push Notification MoneyMate
/// Mendukung notifikasi lokal (instan/terjadwal/peringatan budget) DAN
/// push notification remote via Firebase Cloud Messaging (FCM).
/// Fitur:
///  1. Notifikasi instan (saat transaksi berhasil disimpan)
///  2. Notifikasi terjadwal harian (pengingat catat transaksi)
///  3. Notifikasi peringatan budget (saat melebihi batas)
class NotificationService with WidgetsBindingObserver {
  NotificationService._();
  static final NotificationService instance = NotificationService._();

  final FlutterLocalNotificationsPlugin _plugin =
      FlutterLocalNotificationsPlugin();

  bool _initialized = false;
  bool _fcmInitialized = false;
  String? _fcmToken;
  Timer? _pollTimer;
  bool _polling = false;

  static const String _lastSeenKey = 'last_seen_notification_id';
  static const int _idRemoteBase = 2000;

  /// Token FCM perangkat saat ini (null jika FCM belum siap).
  String? get fcmToken => _fcmToken;

  /// Apakah polling notifikasi server sedang berjalan.
  bool get isPolling => _polling;

  Future<void> init() async {
    if (_initialized) return;

    tz.initializeTimeZones();
    tz.setLocalLocation(tz.getLocation('Asia/Jakarta'));

    const androidSettings =
        AndroidInitializationSettings('@mipmap/ic_launcher');
    const iosSettings = DarwinInitializationSettings(
      requestAlertPermission: true,
      requestBadgePermission: true,
      requestSoundPermission: true,
    );

    await _plugin.initialize(
      const InitializationSettings(
        android: androidSettings,
        iOS: iosSettings,
      ),
    );

    final androidPlugin = _plugin
        .resolvePlatformSpecificImplementation<
            AndroidFlutterLocalNotificationsPlugin>();

    // Buat kanal agar push FCM (background) punya kanal yang sama.
    await androidPlugin?.createNotificationChannel(
      const AndroidNotificationChannel(
        'moneymate_channel',
        'MoneyMate Notifikasi',
        description: 'Notifikasi transaksi, budget, dan pengingat harian',
        importance: Importance.high,
      ),
    );

    // Minta izin di Android 13+
    await androidPlugin?.requestNotificationsPermission();

    _initialized = true;
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && _polling) {
      unawaited(_pollOnce());
    }
  }

  /// Tampilkan notifikasi server (admin, login perangkat baru, dll.) ke
  /// notification center perangkat, bukan hanya di dalam aplikasi.
  Future<void> showRemoteNotification({
    required int id,
    required String title,
    String? body,
  }) async {
    if (!_initialized) await init();
    final notificationId = _idRemoteBase + (id % 100000);
    await _plugin.show(notificationId, title, body ?? '', _details);
  }

  /// Mulai memantau notifikasi server dan tampilkan yang baru sebagai
  /// notifikasi sistem. `resetBaseline` dipakai setelah login agar notifikasi
  /// lama tidak muncul beruntun.
  Future<void> startNotificationPolling({bool resetBaseline = false}) async {
    final prefs = await SharedPreferences.getInstance();
    if (resetBaseline) {
      await prefs.remove(_lastSeenKey);
    }

    if (_polling) {
      unawaited(_pollOnce());
      return;
    }

    _polling = true;
    WidgetsBinding.instance.addObserver(this);
    unawaited(_pollOnce());
    _pollTimer = Timer.periodic(
      const Duration(seconds: 8),
      (_) => _pollOnce(),
    );
  }

  Future<void> stopNotificationPolling({bool clearSeen = false}) async {
    _pollTimer?.cancel();
    _pollTimer = null;
    _polling = false;
    WidgetsBinding.instance.removeObserver(this);
    if (clearSeen) {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_lastSeenKey);
    }
  }

  Future<void> _pollOnce() async {
    if (!_polling) return;
    if (ApiService.token == null || ApiService.token!.isEmpty) return;

    final list = await ApiService.fetchNotifications();
    if (list.isEmpty) return;

    final ids = list
        .map((item) => int.tryParse('${item['id']}') ?? 0)
        .where((id) => id > 0)
        .toList();
    if (ids.isEmpty) return;
    final maxId = ids.reduce((a, b) => a > b ? a : b);

    final prefs = await SharedPreferences.getInstance();
    final lastSeen = prefs.getInt(_lastSeenKey);
    if (lastSeen == null) {
      // Baseline pertama kali: jangan tampilkan seluruh riwayat notifikasi.
      await prefs.setInt(_lastSeenKey, maxId);
      return;
    }

    final fresh = list.where((item) {
      final id = int.tryParse('${item['id']}') ?? 0;
      return id > lastSeen;
    }).toList()
      ..sort((a, b) => (int.tryParse('${a['id']}') ?? 0)
          .compareTo(int.tryParse('${b['id']}') ?? 0));

    if (fresh.isNotEmpty) {
      final toShow = fresh.length > 5 ? fresh.sublist(fresh.length - 5) : fresh;
      for (final item in toShow) {
        final id = int.tryParse('${item['id']}') ?? 0;
        final title = (item['title'] ?? 'MoneyMate').toString();
        final message = (item['message'] ?? '').toString();
        await showRemoteNotification(id: id, title: title, body: message);
      }
    }

    await prefs.setInt(_lastSeenKey, maxId);
  }

  /// Inisialisasi Firebase Cloud Messaging (push remote).
  /// Aman dipanggil berkali-kali. Jika Firebase belum dikonfigurasi, dilewati
  /// tanpa mengganggu notifikasi lokal.
  Future<void> initFcm() async {
    if (_fcmInitialized) return;

    if (!DefaultFirebaseOptions.isConfigured) {
      debugPrint('[FCM] Firebase belum dikonfigurasi; push remote dilewati.');
      return;
    }

    try {
      if (Firebase.apps.isEmpty) {
        await Firebase.initializeApp(
          options: DefaultFirebaseOptions.currentPlatform,
        );
      }

      FirebaseMessaging.onBackgroundMessage(firebaseBackgroundHandler);

      final messaging = FirebaseMessaging.instance;

      await messaging.requestPermission(
        alert: true,
        badge: true,
        sound: true,
      );
      await messaging.setForegroundNotificationPresentationOptions(
        alert: true,
        badge: true,
        sound: true,
      );

      // getToken/onTokenRefresh sengaja dipakai karena backend mengirim via
      // firebase-admin yang membutuhkan FCM registration token.
      // ignore: deprecated_member_use
      _fcmToken = await messaging.getToken();

      // ignore: deprecated_member_use
      messaging.onTokenRefresh.listen((token) async {
        _fcmToken = token;
        await syncTokenToBackend();
      });

      // Tampilkan push yang masuk saat aplikasi sedang dibuka.
      FirebaseMessaging.onMessage.listen((message) {
        final notification = message.notification;
        if (notification != null) {
          _plugin.show(
            _idPush,
            notification.title,
            notification.body,
            _details,
          );
        }
      });

      await syncTokenToBackend();
      _fcmInitialized = true;
      debugPrint('[FCM] Siap. Token: ${_fcmToken != null ? 'ada' : 'kosong'}');
    } catch (e) {
      debugPrint('[FCM] Gagal inisialisasi: $e');
    }
  }

  /// Kirim token FCM perangkat ke backend (hanya jika sedang login).
  Future<void> syncTokenToBackend() async {
    final token = _fcmToken;
    if (token == null || token.isEmpty) return;
    if (ApiService.token == null || ApiService.token!.isEmpty) return;

    final platform =
        defaultTargetPlatform == TargetPlatform.iOS ? 'ios' : 'android';
    await ApiService.registerDeviceToken(token, platform: platform);
  }

  /// Hapus token perangkat dari backend (dipanggil saat logout).
  Future<void> unregisterDeviceFromBackend() async {
    final token = _fcmToken;
    if (token == null || token.isEmpty) return;
    await ApiService.unregisterDeviceToken(token);
  }

  /// ID unik per tipe notifikasi
  static const int _idTransaksi = 1001;
  static const int _idPengingatHarian = 1002;
  static const int _idBudgetWarning = 1003;
  static const int _idPush = 1004;

  AndroidNotificationDetails get _androidDefault =>
      const AndroidNotificationDetails(
        'moneymate_channel',
        'MoneyMate Notifikasi',
        channelDescription: 'Notifikasi transaksi, budget, dan pengingat harian',
        importance: Importance.high,
        priority: Priority.high,
        color: Color(0xFF592314),
        icon: '@mipmap/ic_launcher',
        largeIcon: DrawableResourceAndroidBitmap('ic_notification_large'),
        category: AndroidNotificationCategory.status,
        visibility: NotificationVisibility.public,
        ticker: 'MoneyMate',
      );

  NotificationDetails get _details => NotificationDetails(
        android: _androidDefault,
        iOS: const DarwinNotificationDetails(
          presentAlert: true,
          presentBadge: true,
          presentSound: true,
        ),
      );

  /// Notifikasi instan setelah transaksi berhasil disimpan
  Future<void> showTransaksiTersimpan({
    required String kategori,
    required String nominal,
    required String tipe, // 'pemasukan' atau 'pengeluaran'
  }) async {
    await _plugin.show(
      _idTransaksi,
      tipe == 'pemasukan' ? 'Pemasukan Dicatat' : 'Pengeluaran Dicatat',
      '$kategori — $nominal',
      _details,
    );
  }

  /// Notifikasi peringatan budget mendekati atau melebihi batas
  Future<void> showBudgetWarning({
    required String kategori,
    required int persen,
  }) async {
    final bool overBudget = persen >= 100;
    await _plugin.show(
      _idBudgetWarning,
      overBudget ? 'Budget $kategori Melebihi Batas' : 'Budget $kategori Hampir Habis',
      overBudget
          ? 'Pengeluaran $kategori sudah $persen% dari limit bulan ini.'
          : 'Sudah terpakai $persen% dari limit budget $kategori.',
      _details,
    );
  }

  /// Jadwalkan pengingat harian pada jam tertentu
  Future<void> schedulePengingatHarian({
    required int jamHari,   // 0-23
    required int menitHari, // 0-59
  }) async {
    await _plugin.cancelAll();

    final now = tz.TZDateTime.now(tz.local);
    var scheduled = tz.TZDateTime(
      tz.local,
      now.year,
      now.month,
      now.day,
      jamHari,
      menitHari,
    );

    if (scheduled.isBefore(now)) {
      scheduled = scheduled.add(const Duration(days: 1));
    }

    Future<void> scheduleWith(AndroidScheduleMode mode) {
      return _plugin.zonedSchedule(
        _idPengingatHarian,
        '📊 Jangan Lupa Catat Keuangan!',
        'Yuk catat transaksi hari ini di MoneyMate 💪',
        scheduled,
        _details,
        uiLocalNotificationDateInterpretation:
            UILocalNotificationDateInterpretation.absoluteTime,
        androidScheduleMode: mode,
        matchDateTimeComponents: DateTimeComponents.time,
      );
    }

    try {
      await scheduleWith(AndroidScheduleMode.exactAllowWhileIdle);
    } catch (e) {
      // Android 12+ bisa menolak exact alarm bila izin belum diberikan.
      // Minta izin lalu fallback ke jadwal inexact agar tidak error.
      debugPrint('[Notification] Exact alarm gagal, fallback inexact: $e');
      await _plugin
          .resolvePlatformSpecificImplementation<
              AndroidFlutterLocalNotificationsPlugin>()
          ?.requestExactAlarmsPermission();
      await scheduleWith(AndroidScheduleMode.inexactAllowWhileIdle);
    }
  }

  /// Batalkan semua notifikasi terjadwal
  Future<void> cancelAll() async => _plugin.cancelAll();
}
