import 'package:flutter/foundation.dart';

/// Notifier transaksi terakhir (dipakai untuk refresh daftar setelah tambah
/// transaksi). Dipisah dari screen agar bisa direset saat logout tanpa
/// menimbulkan import melingkar.
final ValueNotifier<Map<String, dynamic>?> newTransactionNotifier =
    ValueNotifier<Map<String, dynamic>?>(null);
