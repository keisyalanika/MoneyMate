import 'dart:convert';
import 'dart:math';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/transaction_model.dart';
import '../models/category_model.dart';
import '../models/budget_model.dart';

class ApiService {
  static const String _envBaseUrl = String.fromEnvironment('API_BASE_URL');

  static String? _resolvedBaseUrl;

  // Use 10.0.2.2 for Android Emulator, localhost for iOS / Desktop / Web.
  // Untuk HP fisik, panggil ApiService.initialize() agar host yang benar
  // (localhost via `adb reverse`) otomatis dipilih.
  static String get baseUrl {
    if (_envBaseUrl.isNotEmpty) return _envBaseUrl;
    if (_resolvedBaseUrl != null) return _resolvedBaseUrl!;
    if (kIsWeb) return 'http://localhost:5000/api';
    if (defaultTargetPlatform == TargetPlatform.android) {
      return 'http://10.0.2.2:5000/api';
    }
    return 'http://localhost:5000/api';
  }

  /// Deteksi host backend yang bisa dijangkau pada perangkat Android.
  /// Emulator memakai 10.0.2.2; HP fisik memakai localhost lewat `adb reverse`.
  static Future<void> initialize() async {
    if (_envBaseUrl.isNotEmpty) return;
    if (kIsWeb || defaultTargetPlatform != TargetPlatform.android) return;

    for (final host in const ['10.0.2.2', '127.0.0.1']) {
      if (await _isReachable(host)) {
        _resolvedBaseUrl = 'http://$host:5000/api';
        return;
      }
    }
  }

  static Future<bool> _isReachable(String host) async {
    try {
      await http
          .get(Uri.parse('http://$host:5000/api'))
          .timeout(const Duration(milliseconds: 800));
      return true;
    } catch (_) {
      return false;
    }
  }

  static String? token;

  /// Timeout default panggilan API agar UI tidak menggantung terlalu lama.
  static const Duration _apiTimeout = Duration(seconds: 4);

  /// Cooldown setelah koneksi gagal. Selama cooldown, permintaan langsung
  /// dianggap gagal tanpa menunggu timeout berulang kali.
  static DateTime? _offlineUntil;

  static bool get isOfflineBlocked =>
      _offlineUntil != null && DateTime.now().isBefore(_offlineUntil!);

  static void _markOffline() {
    _offlineUntil = DateTime.now().add(const Duration(seconds: 20));
  }

  static void _markOnline() {
    _offlineUntil = null;
  }

  static Map<String, String> get headers {
    final map = {'Content-Type': 'application/json'};
    if (token != null && token!.isNotEmpty) {
      map['Authorization'] = 'Bearer $token';
    }
    return map;
  }

  static String get origin {
    if (baseUrl.endsWith('/api')) {
      return baseUrl.substring(0, baseUrl.length - 4);
    }
    return baseUrl;
  }

  static String resolveMediaUrl(String? value) {
    final path = (value ?? '').trim();
    if (path.isEmpty) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    return path.startsWith('/') ? '$origin$path' : '$origin/$path';
  }

  /// ID perangkat stabil per instalasi aplikasi untuk deteksi login.
  static Future<String> getOrCreateDeviceId() async {
    final prefs = await SharedPreferences.getInstance();
    final existing = prefs.getString('device_id');
    if (existing != null && existing.isNotEmpty) return existing;
    final random = Random.secure().nextInt(0x7fffffff);
    final id = 'dev-${DateTime.now().millisecondsSinceEpoch}-$random';
    await prefs.setString('device_id', id);
    return id;
  }

  static String get currentDeviceName {
    if (kIsWeb) return 'Web Browser';
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return 'Perangkat Android';
      case TargetPlatform.iOS:
        return 'Perangkat iOS';
      default:
        return 'Perangkat';
    }
  }

  // ================= PERANGKAT LOGIN =================
  static Future<List<Map<String, dynamic>>> fetchLoginDevices() async {
    if (isOfflineBlocked) return [];
    try {
      final response = await http
          .get(Uri.parse('$baseUrl/auth/devices'), headers: headers)
          .timeout(_apiTimeout);
      if (response.statusCode == 200) {
        _markOnline();
        final Map<String, dynamic> body = json.decode(response.body);
        final dynamic data = body['data'];
        if (data is List) {
          return data.map((e) => Map<String, dynamic>.from(e)).toList();
        }
      }
    } catch (e) {
      _markOffline();
      if (kDebugMode) debugPrint('API Error fetchLoginDevices: $e');
    }
    return [];
  }

  static Future<bool> logoutOtherDevices(String deviceId) async {
    try {
      final response = await http
          .post(
            Uri.parse('$baseUrl/auth/devices/logout-others'),
            headers: headers,
            body: json.encode({'device_id': deviceId}),
          )
          .timeout(_apiTimeout);
      return response.statusCode == 200;
    } catch (e) {
      if (kDebugMode) debugPrint('API Error logoutOtherDevices: $e');
      return false;
    }
  }

  static MediaType _imageMediaType(String filePath) {
    final lower = filePath.toLowerCase();
    if (lower.endsWith('.png')) return MediaType('image', 'png');
    if (lower.endsWith('.webp')) return MediaType('image', 'webp');
    return MediaType('image', 'jpeg');
  }

  static Future<Map<String, dynamic>> uploadAvatar(String filePath) async {
    try {
      if (token == null || token!.isEmpty) {
        return {'success': false, 'message': 'Sesi login tidak valid. Silakan login ulang.'};
      }

      final request = http.MultipartRequest(
        'POST',
        Uri.parse('$baseUrl/users/me/avatar'),
      );
      request.headers['Authorization'] = 'Bearer $token';
      request.files.add(
        await http.MultipartFile.fromPath(
          'avatar',
          filePath,
          contentType: _imageMediaType(filePath),
        ),
      );

      final streamed = await request.send().timeout(const Duration(seconds: 30));
      final response = await http.Response.fromStream(streamed);
      final body = json.decode(response.body) as Map<String, dynamic>;

      if (response.statusCode == 200) {
        final data = body['data'] as Map<String, dynamic>?;
        return {
          'success': true,
          'message': body['message'] ?? 'Foto profil berhasil diperbarui',
          'avatar_url': data?['avatar_url']?.toString() ?? '',
        };
      }

      return {
        'success': false,
        'message': body['message']?.toString() ?? 'Gagal mengunggah foto profil.',
      };
    } catch (e) {
      if (kDebugMode) debugPrint('API Error uploadAvatar: $e');
      return {
        'success': false,
        'message': 'Gagal mengunggah foto. Periksa koneksi ke server.',
      };
    }
  }

  static Future<Map<String, dynamic>> deleteAvatar() async {
    try {
      if (token == null || token!.isEmpty) {
        return {'success': false, 'message': 'Sesi login tidak valid. Silakan login ulang.'};
      }

      final response = await http
          .delete(Uri.parse('$baseUrl/users/me/avatar'), headers: headers)
          .timeout(_apiTimeout);
      final body = json.decode(response.body) as Map<String, dynamic>;

      if (response.statusCode == 200) {
        return {
          'success': true,
          'message': body['message'] ?? 'Foto profil berhasil dihapus',
          'avatar_url': '',
        };
      }

      return {
        'success': false,
        'message': body['message']?.toString() ?? 'Gagal menghapus foto profil.',
      };
    } catch (e) {
      if (kDebugMode) debugPrint('API Error deleteAvatar: $e');
      return {
        'success': false,
        'message': 'Gagal menghapus foto. Periksa koneksi ke server.',
      };
    }
  }

  static bool lastAuthFailed = false;

  /// Mengembalikan `null` bila request gagal agar pemanggil tidak menampilkan
  /// angka nol seolah-olah data valid.
  static Future<Map<String, dynamic>?> fetchSummary() async {
    if (isOfflineBlocked) return null;
    try {
      final response = await http.get(Uri.parse('$baseUrl/summary'), headers: headers).timeout(_apiTimeout);
      if (response.statusCode == 401) lastAuthFailed = true;
      if (response.statusCode == 200) {
        _markOnline();
        final data = json.decode(response.body);
        final payload = data['data'];
        if (payload is Map<String, dynamic>) return payload;
      }
    } catch (e) {
      _markOffline();
      if (kDebugMode) {
        debugPrint('API Error fetchSummary: $e');
      }
    }
    return null;
  }

  /// Mengembalikan `null` bila request gagal, sehingga pemanggil dapat
  /// membedakan "gagal" dari "memang kosong" dan tidak salah menampilkan error.
  static Future<List<TransactionModel>?> fetchTransactions({
    String? categoryId,
    DateTime? startDate,
    DateTime? endDate,
    int? limit,
  }) async {
    if (isOfflineBlocked) return null;
    try {
      String dateParam(DateTime value) {
        final m = value.month.toString().padLeft(2, '0');
        final d = value.day.toString().padLeft(2, '0');
        return '${value.year}-$m-$d';
      }

      final uri = Uri.parse('$baseUrl/transactions').replace(
        queryParameters: {
          if (categoryId != null) 'category_id': categoryId,
          if (startDate != null) 'start_date': dateParam(startDate),
          if (endDate != null) 'end_date': dateParam(endDate),
          if (limit != null) 'limit': '$limit',
        },
      );
      final response = await http.get(uri, headers: headers).timeout(_apiTimeout);
      if (response.statusCode == 401) lastAuthFailed = true;
      if (response.statusCode == 200) {
        _markOnline();
        final Map<String, dynamic> body = json.decode(response.body);
        final List<dynamic> list = body['data'];
        final parsed = list.map((e) => TransactionModel.fromJson(e)).toList();
        return parsed;
      }
    } catch (e) {
      _markOffline();
      if (kDebugMode) {
        debugPrint('API Error fetchTransactions: $e');
      }
    }
    return null;
  }

  static Future<List<TransactionModel>> fetchCategoryTransactions({
    required String categoryId,
    required int month,
    required int year,
  }) async {
    try {
      String dateParam(DateTime value) {
        final m = value.month.toString().padLeft(2, '0');
        final d = value.day.toString().padLeft(2, '0');
        return '${value.year}-$m-$d';
      }

      final start = DateTime(year, month, 1);
      final end = DateTime(year, month + 1, 0);
      final uri = Uri.parse('$baseUrl/transactions').replace(
        queryParameters: {
          'category_id': categoryId,
          'type': 'expense',
          'start_date': dateParam(start),
          'end_date': dateParam(end),
          'limit': '30',
        },
      );
      final response = await http.get(uri, headers: headers).timeout(_apiTimeout);
      if (response.statusCode == 200) {
        final Map<String, dynamic> body = json.decode(response.body);
        final List<dynamic> list = body['data'] ?? [];
        return list.map((e) => TransactionModel.fromJson(e)).toList();
      }
    } catch (e) {
      if (kDebugMode) {
        debugPrint('API Error fetchCategoryTransactions: $e');
      }
    }
    return [];
  }

  static Future<bool> addTransaction(Map<String, dynamic> payload) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/transactions'),
        headers: headers,
        body: json.encode(payload),
      ).timeout(_apiTimeout);
      return response.statusCode == 201;
    } catch (e) {
      if (kDebugMode) {
        debugPrint('API Error addTransaction: $e');
      }
      return false;
    }
  }

  static Future<bool> deleteTransaction(int id) async {
    try {
      final response = await http
          .delete(Uri.parse('$baseUrl/transactions/$id'), headers: headers)
          .timeout(_apiTimeout);
      return response.statusCode == 200 || response.statusCode == 204;
    } catch (e) {
      if (kDebugMode) {
        debugPrint('API Error deleteTransaction: $e');
      }
      return false;
    }
  }

  static Future<List<CategoryModel>> fetchCategories({String? type}) async {
    if (isOfflineBlocked) return [];
    try {
      final uri = Uri.parse('$baseUrl/categories').replace(
        queryParameters: type != null ? {'type': type} : null,
      );
      final response = await http.get(uri, headers: headers).timeout(_apiTimeout);
      if (response.statusCode == 200) {
        _markOnline();
        final Map<String, dynamic> body = json.decode(response.body);
        final List<dynamic> list = body['data'];
        return list.map((e) => CategoryModel.fromJson(e)).toList();
      }
    } catch (e) {
      _markOffline();
      if (kDebugMode) {
        debugPrint('API Error fetchCategories: $e');
      }
    }
    return [];
  }

  static String? lastCategoryError;

  static Future<CategoryModel?> createCategory({
    required String name,
    String type = 'expense',
    String? icon,
  }) async {
    lastCategoryError = null;
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/categories'),
        headers: headers,
        body: json.encode({
          'name': name,
          'type': type,
          if (icon != null) 'icon': icon,
        }),
      ).timeout(_apiTimeout);
      final body = json.decode(response.body);
      if (response.statusCode == 201) {
        return CategoryModel.fromJson(body['data']);
      }
      lastCategoryError = body['message']?.toString();
    } catch (e) {
      lastCategoryError = 'Gagal menambahkan kategori. Periksa koneksi ke server.';
      if (kDebugMode) {
        debugPrint('API Error createCategory: $e');
      }
    }
    return null;
  }

  static Future<bool> updateCategory(
    String id, {
    String? name,
    String? type,
    String? icon,
  }) async {
    lastCategoryError = null;
    try {
      final response = await http.put(
        Uri.parse('$baseUrl/categories/$id'),
        headers: headers,
        body: json.encode({
          if (name != null) 'name': name,
          if (type != null) 'type': type,
          if (icon != null) 'icon': icon,
        }),
      ).timeout(_apiTimeout);
      if (response.statusCode == 200) return true;
      final body = json.decode(response.body);
      lastCategoryError = body['message']?.toString();
    } catch (e) {
      lastCategoryError = 'Gagal menyimpan kategori. Periksa koneksi ke server.';
      if (kDebugMode) {
        debugPrint('API Error updateCategory: $e');
      }
    }
    return false;
  }

  static Future<bool> deleteCategory(String id) async {
    lastCategoryError = null;
    try {
      final response = await http.delete(
        Uri.parse('$baseUrl/categories/$id'),
        headers: headers,
      ).timeout(_apiTimeout);
      if (response.statusCode == 200) return true;
      final body = json.decode(response.body);
      lastCategoryError = body['message']?.toString();
    } catch (e) {
      lastCategoryError = 'Gagal menghapus kategori. Periksa koneksi ke server.';
      if (kDebugMode) {
        debugPrint('API Error deleteCategory: $e');
      }
    }
    return false;
  }

  /// Mengembalikan `null` bila request gagal, sehingga pemanggil bisa
  /// mempertahankan data terakhir alih-alih mereset tampilan ke kosong.
  static Future<List<BudgetModel>?> fetchBudgets({int? month, int? year}) async {
    if (isOfflineBlocked) return null;
    try {
      final query = <String, String>{
        if (month != null) 'month': '$month',
        if (year != null) 'year': '$year',
      };
      final uri = Uri.parse('$baseUrl/budgets').replace(
        queryParameters: query.isEmpty ? null : query,
      );
      final response = await http.get(uri, headers: headers).timeout(_apiTimeout);
      if (response.statusCode == 401) lastAuthFailed = true;
      if (response.statusCode == 200) {
        _markOnline();
        final Map<String, dynamic> body = json.decode(response.body);
        final List<dynamic> list = body['data'] ?? [];
        return list.map((e) => BudgetModel.fromJson(e)).toList();
      }
    } catch (e) {
      _markOffline();
      if (kDebugMode) {
        debugPrint('API Error fetchBudgets: $e');
      }
    }
    return null;
  }

  static Future<bool> addBudget(Map<String, dynamic> payload) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/budgets'),
        headers: headers,
        body: json.encode(payload),
      ).timeout(_apiTimeout);
      return response.statusCode == 201;
    } catch (e) {
      if (kDebugMode) {
        debugPrint('API Error addBudget: $e');
      }
      return false;
    }
  }

  static Future<bool> updateBudget(String id, {required int amount}) async {
    try {
      final response = await http.put(
        Uri.parse('$baseUrl/budgets/$id'),
        headers: headers,
        body: json.encode({'amount': amount}),
      ).timeout(_apiTimeout);
      return response.statusCode == 200;
    } catch (e) {
      if (kDebugMode) {
        debugPrint('API Error updateBudget: $e');
      }
      return false;
    }
  }

  static Future<bool> deleteBudget(String id) async {
    try {
      final response = await http.delete(
        Uri.parse('$baseUrl/budgets/$id'),
        headers: headers,
      ).timeout(_apiTimeout);
      return response.statusCode == 200;
    } catch (e) {
      if (kDebugMode) {
        debugPrint('API Error deleteBudget: $e');
      }
      return false;
    }
  }

  // ================= GOALS (OFFLINE-FIRST DENGAN LOCAL STORAGE & SYNC API) =================
  static const String _goalsKeyPrefix = 'moneymate_goals_storage_';
  static String? lastGoalError;

  /// Identitas akun aktif agar cache lokal (goal/draf) tidak bocor
  /// antar pengguna di perangkat yang sama.
  static String _activeAccountKey = '';

  static void setActiveAccount(String? email) {
    _activeAccountKey = (email ?? '').trim().toLowerCase();
  }

  static String get accountStorageKey =>
      _activeAccountKey.trim().isEmpty ? 'guest' : _activeAccountKey.trim();

  static String get _goalsKey => '$_goalsKeyPrefix$accountStorageKey';

  static String _goalIdString(dynamic id) => id?.toString() ?? '';

  static bool _isServerGoalId(dynamic id) =>
      RegExp(r'^\d+$').hasMatch(_goalIdString(id));

  static String _goalFundsKey(dynamic goalId) =>
      'moneymate_goal_funds_${accountStorageKey}_${_goalIdString(goalId)}';

  static String get _pinnedGoalKey => 'moneymate_pinned_goal_$accountStorageKey';

  /// Id goal yang disematkan agar tampil di kartu "Pencapaian Goals" dashboard.
  static Future<String?> getPinnedGoalId() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final value = prefs.getString(_pinnedGoalKey);
      return (value == null || value.trim().isEmpty) ? null : value.trim();
    } catch (_) {
      return null;
    }
  }

  /// Simpan / lepas goal yang disematkan. Hanya satu goal yang bisa disematkan.
  static Future<void> setPinnedGoalId(String? goalId) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final value = (goalId ?? '').trim();
      if (value.isEmpty) {
        await prefs.remove(_pinnedGoalKey);
      } else {
        await prefs.setString(_pinnedGoalKey, value);
      }
    } catch (_) {}
  }

  static Future<List<Map<String, dynamic>>> _getLocalGoals() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final String? str = prefs.getString(_goalsKey);
      if (str != null && str.trim().isNotEmpty) {
        final List<dynamic> decoded = json.decode(str);
        return decoded.map((e) => Map<String, dynamic>.from(e)).toList();
      }
    } catch (_) {}
    return [];
  }

  static Future<void> _setLocalGoals(List<Map<String, dynamic>> goals) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_goalsKey, json.encode(goals));
    } catch (_) {}
  }

  static Future<List<Map<String, dynamic>>> _getLocalFunds(dynamic goalId) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final String? str = prefs.getString(_goalFundsKey(goalId));
      if (str != null && str.trim().isNotEmpty) {
        final List<dynamic> decoded = json.decode(str);
        return decoded.map((e) => Map<String, dynamic>.from(e)).toList();
      }
    } catch (_) {}
    return [];
  }

  static Future<void> _setLocalFunds(
    dynamic goalId,
    List<Map<String, dynamic>> funds,
  ) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_goalFundsKey(goalId), json.encode(funds));
    } catch (_) {}
  }

  static Future<void> _replaceLocalGoal(Map<String, dynamic> item) async {
    final current = await _getLocalGoals();
    final idx = current.indexWhere(
      (g) => _goalIdString(g['id']) == _goalIdString(item['id']),
    );
    if (idx >= 0) {
      current[idx] = item;
    } else {
      current.insert(0, item);
    }
    await _setLocalGoals(current);
  }

  static Future<double> _applyLocalFund({
    required dynamic goalId,
    required double amount,
    String? note,
    double? forcedAmount,
    bool? completed,
    bool pendingSync = false,
  }) async {
    final current = await _getLocalGoals();
    final idx = current.indexWhere(
      (g) => _goalIdString(g['id']) == _goalIdString(goalId),
    );

    double updatedAmount = forcedAmount ?? amount;
    bool isCompleted = completed ?? false;

    if (idx >= 0) {
      final double curr =
          double.tryParse('${current[idx]['current_amount'] ?? 0}') ?? 0.0;
      final double target =
          double.tryParse('${current[idx]['target_amount'] ?? 0}') ?? 0.0;
      updatedAmount = forcedAmount ?? (curr + amount);
      isCompleted = completed ?? (target > 0 && updatedAmount >= target);
      current[idx]['current_amount'] = updatedAmount;
      current[idx]['is_completed'] = isCompleted ? 1 : 0;
      await _setLocalGoals(current);
    }

    final funds = await _getLocalFunds(goalId);
    funds.insert(0, {
      'id': 'fund_${DateTime.now().millisecondsSinceEpoch}',
      'goal_id': goalId,
      'amount': amount,
      'note': note ?? 'Setoran tabungan',
      'created_at': DateTime.now().toIso8601String(),
      'pending_sync': pendingSync,
    });
    await _setLocalFunds(goalId, funds);

    return updatedAmount;
  }

  static bool _syncingGoals = false;

  /// Kirim goal yang dibuat saat offline ke server, lalu ganti id sementaranya
  /// dengan id server agar setoran dana bisa dilakukan.
  static Future<void> _syncPendingGoals() async {
    if (_syncingGoals) return;
    if (token == null || token!.isEmpty) return;

    final local = await _getLocalGoals();
    final pending = local.where((g) => !_isServerGoalId(g['id'])).toList();
    if (pending.isEmpty) return;

    _syncingGoals = true;
    try {
      for (final goal in pending) {
        final tempId = _goalIdString(goal['id']);
        final payload = <String, dynamic>{
          'title': goal['title'],
          'target_amount': goal['target_amount'],
          if (goal['icon'] != null) 'icon': goal['icon'],
          if (goal['deadline'] != null) 'deadline': goal['deadline'],
          if (goal['initial_deposit'] != null)
            'initial_deposit': goal['initial_deposit'],
        };

        try {
          final response = await http
              .post(
                Uri.parse('$baseUrl/goals'),
                headers: headers,
                body: json.encode(payload),
              )
              .timeout(_apiTimeout);

          if (response.statusCode == 201) {
            final body = json.decode(response.body);
            final raw = body['data'];
            if (raw is Map) {
              final serverGoal = Map<String, dynamic>.from(raw);
              for (final key in ['title', 'target_amount', 'icon', 'deadline']) {
                serverGoal[key] ??= goal[key];
              }

              final list = await _getLocalGoals();
              list.removeWhere((g) => _goalIdString(g['id']) == tempId);
              list.insert(0, serverGoal);
              await _setLocalGoals(list);

              try {
                final prefs = await SharedPreferences.getInstance();
                await prefs.remove(_goalFundsKey(tempId));
              } catch (_) {}
            }
          }
        } catch (e) {
          if (kDebugMode) debugPrint('API syncPendingGoals error: $e');
          break;
        }
      }
    } finally {
      _syncingGoals = false;
    }
  }

  static Future<List<Map<String, dynamic>>> fetchGoals() async {
    if (isOfflineBlocked) return _getLocalGoals();
    await _syncPendingGoals();
    try {
      final response = await http
          .get(Uri.parse('$baseUrl/goals'), headers: headers)
          .timeout(_apiTimeout);
      if (response.statusCode == 200) {
        _markOnline();
        final Map<String, dynamic> body = json.decode(response.body);
        final List<dynamic> list = body['data'] ?? [];
        final remote = list.map((e) => Map<String, dynamic>.from(e)).toList();
        final local = await _getLocalGoals();
        final pendingLocal = local.where((g) {
          final id = _goalIdString(g['id']);
          final isTempId = id.isNotEmpty && !RegExp(r'^\d+$').hasMatch(id);
          if (!isTempId) return false;

          final title = g['title']?.toString().trim().toLowerCase() ?? '';
          final target =
              double.tryParse('${g['target_amount'] ?? 0}') ?? 0.0;
          final matchedRemote = remote.any((r) {
            if (_goalIdString(r['id']) == id) return true;
            final rTitle =
                r['title']?.toString().trim().toLowerCase() ?? '';
            final rTarget =
                double.tryParse('${r['target_amount'] ?? 0}') ?? 0.0;
            return rTitle == title && rTarget == target;
          });
          return !matchedRemote;
        }).toList();
        final merged = [...remote, ...pendingLocal];
        await _setLocalGoals(merged);
        return merged;
      }
    } catch (e) {
      _markOffline();
      if (kDebugMode) debugPrint('API fetchGoals offline, using local storage: $e');
    }
    return await _getLocalGoals();
  }

  /// Simpan goal ke penyimpanan lokal saja (langkah optimistic).
  /// Mengembalikan item lokal (id sementara) atau null bila gagal.
  static Future<Map<String, dynamic>?> _saveGoalLocal(
    Map<String, dynamic> payload,
  ) async {
    try {
      final current = await _getLocalGoals();
      final tempId = 'goal_${DateTime.now().millisecondsSinceEpoch}';
      final item = Map<String, dynamic>.from(payload);
      final double initDeposit = double.tryParse(
              '${payload['initial_deposit'] ?? payload['current_amount'] ?? 0}') ??
          0.0;
      item['id'] = tempId;
      item['current_amount'] = initDeposit;
      item['is_completed'] = 0;
      item['created_at'] = DateTime.now().toIso8601String();
      current.insert(0, item);
      await _setLocalGoals(current);

      if (initDeposit > 0) {
        await _setLocalFunds(tempId, [
          {
            'id': 'fund_${DateTime.now().millisecondsSinceEpoch}',
            'goal_id': tempId,
            'amount': initDeposit,
            'note': 'Setoran awal goal',
            'created_at': DateTime.now().toIso8601String(),
          },
        ]);
      }
      return item;
    } catch (e) {
      if (kDebugMode) debugPrint('API saveGoalLocal error: $e');
      return null;
    }
  }

  /// Sinkronkan goal lokal (id sementara) ke server. Bila server menolak,
  /// hapus goal sementara. Bila offline, goal tetap tersimpan sebagai pending.
  static Future<bool> _syncCreatedGoal(
    Map<String, dynamic> item,
    Map<String, dynamic> payload,
  ) async {
    // Hindari pengiriman ganda dengan _syncPendingGoals/fetchGoals.
    if (_syncingGoals) return true;
    _syncingGoals = true;

    final tempId = _goalIdString(item['id']);
    final double initDeposit =
        double.tryParse('${item['current_amount'] ?? 0}') ?? 0.0;
    try {
      final response = await http
          .post(
            Uri.parse('$baseUrl/goals'),
            headers: headers,
            body: json.encode(payload),
          )
          .timeout(const Duration(seconds: 4));

      if (response.statusCode == 201) {
        final body = json.decode(response.body);
        final raw = body['data'];
        if (raw is Map) {
          final serverGoal = Map<String, dynamic>.from(raw);
          serverGoal['current_amount'] ??= initDeposit;
          for (final key in ['title', 'target_amount', 'icon', 'deadline']) {
            serverGoal[key] ??= item[key];
          }
          await _replaceLocalGoal(serverGoal);

          final list = await _getLocalGoals();
          list.removeWhere((g) => _goalIdString(g['id']) == tempId);
          await _setLocalGoals(list);
          try {
            final prefs = await SharedPreferences.getInstance();
            await prefs.remove(_goalFundsKey(tempId));
          } catch (_) {}
        }
        return true;
      }

      try {
        final body = json.decode(response.body);
        lastGoalError = body['message']?.toString();
      } catch (_) {}

      // Server menolak goal: hapus data sementara agar tidak muncul sebagai goal valid.
      final list = await _getLocalGoals();
      list.removeWhere((g) => _goalIdString(g['id']) == tempId);
      await _setLocalGoals(list);
      try {
        final prefs = await SharedPreferences.getInstance();
        await prefs.remove(_goalFundsKey(tempId));
      } catch (_) {}
      return false;
    } catch (e) {
      if (kDebugMode) debugPrint('API syncCreatedGoal offline fallback: $e');
      return true; // Tetap berhasil karena sudah tersimpan di perangkat lokal
    } finally {
      _syncingGoals = false;
    }
  }

  static Future<bool> addGoal(Map<String, dynamic> payload) async {
    lastGoalError = null;
    final item = await _saveGoalLocal(payload);
    if (item == null) return false;
    return _syncCreatedGoal(item, payload);
  }

  /// Versi optimistic: simpan ke lokal lalu kembalikan item supaya layar bisa
  /// langsung ditutup. Sinkronisasi server dilakukan terpisah di background.
  static Future<Map<String, dynamic>> addGoalOptimistic(
    Map<String, dynamic> payload,
  ) async {
    lastGoalError = null;
    final item = await _saveGoalLocal(payload);
    return {'success': item != null, 'item': item};
  }

  static Future<bool> syncCreatedGoal(
    Map<String, dynamic> item,
    Map<String, dynamic> payload,
  ) =>
      _syncCreatedGoal(item, payload);

  static Future<Map<String, dynamic>> addGoalFund({
    required dynamic goalId,
    required double amount,
    String? note,
    int? walletId,
  }) async {
    if (!amount.isFinite || amount <= 0) {
      return {'success': false, 'message': 'Nominal setoran harus lebih dari 0.'};
    }

    final isServerGoal = _isServerGoalId(goalId);

    // Setoran membutuhkan server agar saldo aktif ikut terpotong.
    if (!isServerGoal) {
      return {
        'success': false,
        'message':
            'Goal ini belum tersinkron dengan server. Sambungkan internet lalu buka ulang halaman Goals.',
      };
    }

    try {
      final response = await http
          .post(
            Uri.parse('$baseUrl/goals/$goalId/funds'),
            headers: headers,
            body: json.encode({
              'amount': amount,
              'note': note ?? 'Setoran tabungan',
              if (walletId != null) 'wallet_id': walletId,
            }),
          )
          .timeout(const Duration(seconds: 5));

      Map<String, dynamic> body = {};
      try {
        body = Map<String, dynamic>.from(json.decode(response.body));
      } catch (_) {}

      if (response.statusCode == 201) {
        final data = body['data'];
        final rawGoal = data is Map ? data['goal'] : null;
        double? serverAmount;
        bool? serverCompleted;
        if (rawGoal is Map) {
          serverAmount = double.tryParse('${rawGoal['current_amount']}');
          final done = rawGoal['is_completed'];
          serverCompleted = done == 1 || done == true;
        }
        final updated = await _applyLocalFund(
          goalId: goalId,
          amount: amount,
          note: note,
          forcedAmount: serverAmount,
          completed: serverCompleted,
        );
        return {
          'success': true,
          'message': body['message'] ?? 'Setoran berhasil.',
          'current_amount': updated,
          'goal': rawGoal,
        };
      }

      return {
        'success': false,
        'message': body['message'] ?? 'Gagal menyetor dana. Silakan coba lagi.',
      };
    } catch (e) {
      if (kDebugMode) debugPrint('API addGoalFund offline: $e');
      return {
        'success': false,
        'message':
            'Tidak dapat terhubung ke server. Saldo aktif hanya bisa dipotong saat online.',
      };
    }
  }

  static Future<List<Map<String, dynamic>>> fetchGoalFunds(dynamic goalId) async {
    final local = await _getLocalFunds(goalId);
    if (!_isServerGoalId(goalId)) return local;

    try {
      final response = await http
          .get(Uri.parse('$baseUrl/goals/$goalId/funds'), headers: headers)
          .timeout(const Duration(seconds: 3));
      if (response.statusCode == 200) {
        final body = json.decode(response.body);
        final rawList = body['data'];
        final remote = rawList is List
            ? rawList
                .whereType<Map>()
                .map((e) => Map<String, dynamic>.from(e))
                .toList()
            : <Map<String, dynamic>>[];
        final pendingLocal =
            local.where((f) => f['pending_sync'] == true).toList();
        final merged = [...remote, ...pendingLocal];
        await _setLocalFunds(goalId, merged);
        return merged;
      }
    } catch (e) {
      if (kDebugMode) debugPrint('API fetchGoalFunds offline, using local: $e');
    }
    return local;
  }

  /// Perbarui data goal (mis. deadline) lalu sinkronkan cache lokal.
  static Future<Map<String, dynamic>?> updateGoal(
    dynamic goalId,
    Map<String, dynamic> payload,
  ) async {
    lastGoalError = null;
    final idStr = _goalIdString(goalId);
    Map<String, dynamic>? serverResult;

    if (_isServerGoalId(goalId)) {
      try {
        final response = await http
            .put(
              Uri.parse('$baseUrl/goals/$idStr'),
              headers: headers,
              body: json.encode(payload),
            )
            .timeout(const Duration(seconds: 4));

        if (response.statusCode == 200) {
          final body = json.decode(response.body);
          if (body['data'] is Map) {
            serverResult = Map<String, dynamic>.from(body['data']);
          }
        } else {
          try {
            final body = json.decode(response.body);
            lastGoalError = body['message']?.toString();
          } catch (_) {}
          return null;
        }
      } catch (e) {
        if (kDebugMode) debugPrint('API updateGoal offline: $e');
        return null;
      }
    }

    final current = await _getLocalGoals();
    final idx = current.indexWhere((g) => _goalIdString(g['id']) == idStr);
    Map<String, dynamic>? localResult;
    if (idx >= 0) {
      final merged = Map<String, dynamic>.from(current[idx]);
      merged.addAll(payload);
      if (serverResult != null) merged.addAll(serverResult);
      current[idx] = merged;
      await _setLocalGoals(current);
      localResult = merged;
    } else if (serverResult != null) {
      await _replaceLocalGoal(serverResult);
      localResult = serverResult;
    }
    return localResult;
  }

  static Future<bool> deleteGoal(dynamic goalId) async {
    if (_isServerGoalId(goalId)) {
      try {
        final response = await http
            .delete(Uri.parse('$baseUrl/goals/$goalId'), headers: headers)
            .timeout(const Duration(seconds: 3));
        if (response.statusCode != 200 && response.statusCode != 404) {
          return false;
        }
      } catch (e) {
        if (kDebugMode) debugPrint('API deleteGoal offline: $e');
        return false;
      }
    }

    final current = await _getLocalGoals();
    current.removeWhere((g) => _goalIdString(g['id']) == _goalIdString(goalId));
    await _setLocalGoals(current);

    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_goalFundsKey(goalId));
    } catch (_) {}

    return true;
  }

  // ================= USERS (ADMIN) =================
  static Future<List<Map<String, dynamic>>> fetchUsers() async {
    try {
      final response = await http.get(Uri.parse('$baseUrl/users'), headers: headers).timeout(_apiTimeout);
      if (response.statusCode == 200) {
        final Map<String, dynamic> body = json.decode(response.body);
        final List<dynamic> list = body['data'] ?? [];
        return list.map((e) => Map<String, dynamic>.from(e)).toList();
      }
    } catch (e) {
      if (kDebugMode) debugPrint('API Error fetchUsers: $e');
    }
    return [];
  }

  // ================= INCOME SOURCES =================
  static Future<List<Map<String, dynamic>>> fetchIncomeSources() async {
    try {
      final response = await http.get(Uri.parse('$baseUrl/income-sources'), headers: headers).timeout(_apiTimeout);
      if (response.statusCode == 200) {
        final Map<String, dynamic> body = json.decode(response.body);
        final List<dynamic> list = body['data'];
        return list.map((e) => Map<String, dynamic>.from(e)).toList();
      }
    } catch (e) {
      if (kDebugMode) debugPrint('API Error fetchIncomeSources: $e');
    }
    return [];
  }

  static Future<bool> addIncomeSource(String sourceName) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/income-sources'),
        headers: headers,
        body: json.encode({'source_name': sourceName}),
      ).timeout(_apiTimeout);
      return response.statusCode == 201;
    } catch (e) {
      if (kDebugMode) debugPrint('API Error addIncomeSource: $e');
      return false;
    }
  }

  // ================= AI INSIGHTS =================
  static Future<List<Map<String, dynamic>>> fetchAiInsights() async {
    try {
      final response = await http.get(Uri.parse('$baseUrl/insights'), headers: headers).timeout(_apiTimeout);
      if (response.statusCode == 200) {
        final Map<String, dynamic> body = json.decode(response.body);
        final List<dynamic> list = body['data'];
        return list.map((e) => Map<String, dynamic>.from(e)).toList();
      }
    } catch (e) {
      if (kDebugMode) debugPrint('API Error fetchAiInsights: $e');
    }
    return [];
  }

  // ================= REPORTS =================
  static Future<List<Map<String, dynamic>>> fetchReports() async {
    try {
      final response = await http.get(Uri.parse('$baseUrl/reports'), headers: headers).timeout(_apiTimeout);
      if (response.statusCode == 200) {
        final Map<String, dynamic> body = json.decode(response.body);
        final List<dynamic> list = body['data'];
        return list.map((e) => Map<String, dynamic>.from(e)).toList();
      }
    } catch (e) {
      if (kDebugMode) debugPrint('API Error fetchReports: $e');
    }
    return [];
  }

  // ================= SETTINGS =================
  static Future<Map<String, dynamic>> fetchUserSettings() async {
    try {
      final response = await http.get(Uri.parse('$baseUrl/settings'), headers: headers).timeout(_apiTimeout);
      if (response.statusCode == 200) {
        final Map<String, dynamic> body = json.decode(response.body);
        return body['data'] ?? {};
      }
    } catch (e) {
      if (kDebugMode) debugPrint('API Error fetchUserSettings: $e');
    }
    return {
      'currency': 'IDR',
      'language': 'id',
      'theme': 'light',
      'notification_enabled': 1,
    };
  }

  static Future<bool> updateUserSettings(Map<String, dynamic> payload) async {
    try {
      final response = await http.put(
        Uri.parse('$baseUrl/settings'),
        headers: headers,
        body: json.encode(payload),
      ).timeout(_apiTimeout);
      return response.statusCode == 200;
    } catch (e) {
      if (kDebugMode) debugPrint('API Error updateUserSettings: $e');
      return false;
    }
  }

  // ================= WALLETS =================
  static Future<Map<String, dynamic>> fetchWallets() async {
    if (isOfflineBlocked) {
      return {'success': false, 'data': [], 'totalBalance': 0};
    }
    try {
      final response = await http.get(Uri.parse('$baseUrl/wallets'), headers: headers).timeout(_apiTimeout);
      if (response.statusCode == 401) lastAuthFailed = true;
      if (response.statusCode == 200) {
        _markOnline();
        return json.decode(response.body);
      }
    } catch (e) {
      _markOffline();
      if (kDebugMode) debugPrint('API Error fetchWallets: $e');
    }
    return {'success': false, 'data': [], 'totalBalance': 0};
  }

  static Future<Map<String, dynamic>> adjustWalletBalance({
    required int walletId,
    required String type, // 'add' or 'subtract'
    required double amount,
    String? note,
    int? categoryId,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/wallets/$walletId/adjust'),
        headers: headers,
        body: json.encode({
          'type': type,
          'amount': amount,
          'note': note ?? (type == 'add' ? 'Penyesuaian Tambah Saldo' : 'Penyesuaian Kurangi Saldo'),
          if (categoryId != null) 'category_id': categoryId,
        }),
      ).timeout(_apiTimeout);
      if (response.statusCode == 200) {
        return json.decode(response.body);
      } else {
        final body = json.decode(response.body);
        return {'success': false, 'message': body['message'] ?? 'Gagal menyesuaikan saldo'};
      }
    } catch (e) {
      if (kDebugMode) debugPrint('API Error adjustWalletBalance: $e');
      return {'success': false, 'message': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> setupInitialWalletBalance(double amount) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/wallets/setup-initial'),
        headers: headers,
        body: json.encode({
          'amount': amount,
          'wallet_name': 'Dompet Utama',
        }),
      ).timeout(_apiTimeout);
      if (response.statusCode == 200) {
        return json.decode(response.body);
      }
    } catch (e) {
      if (kDebugMode) debugPrint('API Error setupInitialWalletBalance: $e');
    }
    return {'success': false};
  }

  // ================= GOOGLE SIGN-IN =================
  static Future<Map<String, dynamic>> loginWithGoogle({
    String? idToken,
    required String email,
    required String name,
    String? avatarUrl,
  }) async {
    try {
      final deviceId = await getOrCreateDeviceId();
      final platform = kIsWeb
          ? 'web'
          : (defaultTargetPlatform == TargetPlatform.iOS ? 'ios' : 'android');
      final response = await http
          .post(
            Uri.parse('$baseUrl/auth/google'),
            headers: {'Content-Type': 'application/json'},
            body: json.encode({
              if (idToken != null && idToken.isNotEmpty) 'idToken': idToken,
              'email': email.trim().toLowerCase(),
              'name': name.trim(),
              if (avatarUrl != null && avatarUrl.isNotEmpty) 'avatarUrl': avatarUrl,
              'device_id': deviceId,
              'device_name': currentDeviceName,
              'platform': platform,
            }),
          )
          .timeout(const Duration(seconds: 10));

      final Map<String, dynamic> body = json.decode(response.body);

      if (response.statusCode == 200 || response.statusCode == 201) {
        return {
          'success': true,
          'data': body,
          'message': body['message'] ?? 'Login dengan Google berhasil',
        };
      }

      return {
        'success': false,
        'message': body['message'] ?? 'Gagal login dengan akun Google.',
      };
    } catch (e) {
      if (kDebugMode) debugPrint('API Error loginWithGoogle: $e');
      return {
        'success': false,
        'message': 'Tidak dapat terhubung ke server backend. Periksa koneksi internet Anda.',
      };
    }
  }

  // ================= LUPA KATA SANDI & OTP =================
  static Future<Map<String, dynamic>> sendForgotPasswordOtp(String email) async {
    try {
      final response = await http
          .post(
            Uri.parse('$baseUrl/auth/forgot-password'),
            headers: {'Content-Type': 'application/json'},
            body: json.encode({'email': email.trim().toLowerCase()}),
          )
          .timeout(const Duration(seconds: 25));

      final body = json.decode(response.body);
      final success = response.statusCode == 200 && body['success'] != false;
      return {
        'success': success,
        'message': body['message'] ??
            (success
                ? 'Kode pemulihan telah dikirim.'
                : 'Gagal mengirim kode pemulihan.'),
      };
    } catch (e) {
      if (kDebugMode) debugPrint('API Error sendForgotPasswordOtp: $e');
      return {
        'success': false,
        'message': 'Tidak dapat terhubung ke server backend. Pastikan server BE aktif.',
      };
    }
  }

  static Future<Map<String, dynamic>> verifyOtp(String email, String otp) async {
    try {
      final response = await http
          .post(
            Uri.parse('$baseUrl/auth/verify-otp'),
            headers: {'Content-Type': 'application/json'},
            body: json.encode({
              'email': email.trim().toLowerCase(),
              'otp': otp.trim(),
            }),
          )
          .timeout(const Duration(seconds: 20));

      final body = json.decode(response.body);
      return {
        'success': response.statusCode == 200,
        'message': body['message'] ?? 'Verifikasi OTP berhasil.',
      };
    } catch (e) {
      if (kDebugMode) debugPrint('API Error verifyOtp: $e');
      return {
        'success': false,
        'message': 'Gagal memverifikasi ke server backend.',
      };
    }
  }

  static Future<Map<String, dynamic>> resetPassword({
    required String email,
    required String newPassword,
    required String otp,
  }) async {
    try {
      final response = await http
          .post(
            Uri.parse('$baseUrl/auth/reset-password'),
            headers: {'Content-Type': 'application/json'},
            body: json.encode({
              'email': email.trim().toLowerCase(),
              'newPassword': newPassword,
              'otp': otp.trim(),
            }),
          )
          .timeout(const Duration(seconds: 20));

      final body = json.decode(response.body);
      return {
        'success': response.statusCode == 200,
        'message': body['message'] ?? 'Kata sandi berhasil diperbarui.',
      };
    } catch (e) {
      if (kDebugMode) debugPrint('API Error resetPassword: $e');
      return {
        'success': false,
        'message': 'Gagal memperbarui sandi ke server backend.',
      };
    }
  }

  static Future<Map<String, dynamic>> changePassword({
    required String currentPassword,
    required String newPassword,
  }) async {
    try {
      final response = await http
          .put(
            Uri.parse('$baseUrl/auth/change-password'),
            headers: headers,
            body: json.encode({
              'currentPassword': currentPassword,
              'newPassword': newPassword,
            }),
          )
          .timeout(const Duration(seconds: 8));

      final body = json.decode(response.body);
      return {
        'success': response.statusCode == 200,
        'message': body['message'] ?? 'Kata sandi berhasil diperbarui.',
      };
    } catch (e) {
      if (kDebugMode) debugPrint('API Error changePassword: $e');
      return {
        'success': false,
        'message': 'Gagal menghubungi server untuk mengubah kata sandi.',
      };
    }
  }

  // ================= NOTIFIKASI =================
  static Future<List<Map<String, dynamic>>> fetchNotifications() async {
    if (isOfflineBlocked) return [];
    try {
      final response = await http
          .get(Uri.parse('$baseUrl/notifications'), headers: headers)
          .timeout(const Duration(seconds: 4));
      if (response.statusCode == 200) {
        _markOnline();
        final Map<String, dynamic> body = json.decode(response.body);
        final dynamic data = body['data'];
        List<dynamic> list = [];
        if (data is Map && data.containsKey('notifications')) {
          list = data['notifications'];
        } else if (data is List) {
          list = data;
        }
        return list.map((e) => Map<String, dynamic>.from(e)).toList();
      }
    } catch (e) {
      _markOffline();
      if (kDebugMode) debugPrint('API Error fetchNotifications: $e');
    }
    return [];
  }

  static Future<bool> markNotificationAsRead(int notifId) async {
    try {
      final response = await http
          .put(Uri.parse('$baseUrl/notifications/$notifId/read'), headers: headers)
          .timeout(const Duration(seconds: 3));
      return response.statusCode == 200;
    } catch (e) {
      if (kDebugMode) debugPrint('API Error markNotificationAsRead: $e');
      return false;
    }
  }

  static Future<bool> markAllNotificationsAsRead() async {
    try {
      final response = await http
          .put(Uri.parse('$baseUrl/notifications/read-all'), headers: headers)
          .timeout(const Duration(seconds: 3));
      return response.statusCode == 200;
    } catch (e) {
      if (kDebugMode) debugPrint('API Error markAllNotificationsAsRead: $e');
      return false;
    }
  }

  // ================= DEVICE TOKEN (FCM) =================
  static Future<bool> registerDeviceToken(
    String token, {
    String platform = 'android',
  }) async {
    if (token.isEmpty) return false;
    if (ApiService.token == null || ApiService.token!.isEmpty) return false;
    try {
      final response = await http
          .post(
            Uri.parse('$baseUrl/notifications/devices'),
            headers: headers,
            body: json.encode({'token': token, 'platform': platform}),
          )
          .timeout(const Duration(seconds: 5));
      return response.statusCode == 200 || response.statusCode == 201;
    } catch (e) {
      if (kDebugMode) debugPrint('API Error registerDeviceToken: $e');
      return false;
    }
  }

  static Future<bool> unregisterDeviceToken(String token) async {
    if (token.isEmpty) return false;
    try {
      final response = await http
          .delete(
            Uri.parse('$baseUrl/notifications/devices'),
            headers: headers,
            body: json.encode({'token': token}),
          )
          .timeout(const Duration(seconds: 5));
      return response.statusCode == 200;
    } catch (e) {
      if (kDebugMode) debugPrint('API Error unregisterDeviceToken: $e');
      return false;
    }
  }

  // ================= PROFIL PENGGUNA =================
  static Future<Map<String, dynamic>?> fetchProfile() async {
    if (isOfflineBlocked) return null;
    try {
      final response = await http
          .get(Uri.parse('$baseUrl/users/me'), headers: headers)
          .timeout(const Duration(seconds: 4));
      if (response.statusCode == 200) {
        _markOnline();
        final body = json.decode(response.body);
        return body['data'] ?? body;
      }
    } catch (e) {
      _markOffline();
      if (kDebugMode) debugPrint('API Error fetchProfile: $e');
    }
    return null;
  }

  static Future<bool> updateProfile(Map<String, dynamic> data) async {
    try {
      final response = await http
          .put(
            Uri.parse('$baseUrl/users/me'),
            headers: headers,
            body: json.encode(data),
          )
          .timeout(const Duration(seconds: 4));
      return response.statusCode == 200;
    } catch (e) {
      if (kDebugMode) debugPrint('API Error updateProfile: $e');
      return false;
    }
  }

  static Future<bool> deleteAccount() async {
    try {
      final response = await http
          .delete(Uri.parse('$baseUrl/users/me'), headers: headers)
          .timeout(const Duration(seconds: 6));
      return response.statusCode == 200;
    } catch (e) {
      if (kDebugMode) debugPrint('API Error deleteAccount: $e');
      return false;
    }
  }
}

