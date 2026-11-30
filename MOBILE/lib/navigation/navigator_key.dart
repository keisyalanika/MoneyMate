import 'package:flutter/material.dart';

/// Kunci navigator global agar layar/logout dapat mengarahkan pengguna ke
/// halaman login tanpa ketergantungan pada BuildContext tertentu.
final GlobalKey<NavigatorState> appNavigatorKey = GlobalKey<NavigatorState>();
