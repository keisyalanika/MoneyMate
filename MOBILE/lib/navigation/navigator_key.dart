import 'package:flutter/material.dart';

/// Kunci navigator global agar layar/logout dapat mengarahkan pengguna ke
/// halaman login tanpa ketergantungan pada BuildContext tertentu.
final GlobalKey<NavigatorState> appNavigatorKey = GlobalKey<NavigatorState>();

/// Kunci ScaffoldMessenger global agar snackbar (mis. gagal sinkron setelah
/// optimistic update) tetap tampil walau layar asal sudah ditutup.
final GlobalKey<ScaffoldMessengerState> appScaffoldMessengerKey =
    GlobalKey<ScaffoldMessengerState>();
