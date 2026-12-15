import 'dart:async';

import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../utils/theme.dart';
import '../utils/notification_helper.dart';
import '../services/auth_provider.dart';
import '../services/notification_service.dart';
import 'adjust_balance_bottom_sheet.dart'; // Import bottom sheet penyesuaian saldo
import 'budget_screen.dart';
import 'goals_screen.dart';
import 'transaction_screen.dart';
import 'laporan_screen.dart';
import 'ai_insight_screen.dart';
import 'ai_chat_screen.dart';
import 'notification_screen.dart';
import '../services/api_service.dart';
import '../utils/currency_formatter.dart';
import '../utils/note_formatter.dart';
import '../widgets/user_avatar.dart';
import '../widgets/accessible_touch.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({Key? key}) : super(key: key);

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> with WidgetsBindingObserver {
  bool _hideBalance = false;
  late Future<List<Map<String, dynamic>>> _goalsFuture;
  Timer? _notificationTimer;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _goalsFuture = ApiService.fetchGoals();
    _loadBalanceVisibility();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      Provider.of<AuthProvider>(context, listen: false).refreshFinance();
      _checkAdminNotifications();
      _checkGoalReminder();
    });
    _startNotificationTimer();
  }

  void _startNotificationTimer() {
    _notificationTimer?.cancel();
    _notificationTimer = Timer.periodic(
      const Duration(seconds: 10),
      (_) {
        _checkAdminNotifications();
        _checkGoalReminder();
      },
    );
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _notificationTimer?.cancel();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _checkAdminNotifications();
      _checkGoalReminder();
      _startNotificationTimer();
    } else if (state == AppLifecycleState.paused ||
        state == AppLifecycleState.inactive) {
      _notificationTimer?.cancel();
    }
  }

  Future<void> _checkGoalReminder() async {
    if (!mounted) return;
    try {
      final prefs = await SharedPreferences.getInstance();
      final account = ApiService.accountStorageKey;
      final payday = prefs.getInt('goal_payday_day_$account');
      final enabled = prefs.getBool('goal_reminder_enabled_$account') ?? true;
      if (!enabled || payday == null) return;

      final now = DateTime.now();
      final lastDayOfMonth = DateTime(now.year, now.month + 1, 0).day;
      final effectivePayday = payday > lastDayOfMonth ? lastDayOfMonth : payday;
      if (now.day != effectivePayday) return;

      final lastKey = 'last_goal_reminder_$account';
      final todayKey = '${now.year}-${now.month}-${now.day}';
      if (prefs.getString(lastKey) == todayKey) return;

      final goals = await ApiService.fetchGoals();
      final activeGoals = goals.where((goal) {
        final completed = goal['is_completed'] == true || goal['is_completed'] == 1;
        return !completed;
      }).toList();
      if (activeGoals.isEmpty) return;

      await prefs.setString(lastKey, todayKey);
      if (!mounted) return;
      NotificationHelper.showTopNotification(
        context,
        'Hari gajian! Sisihkan dana untuk ${activeGoals.length} goal aktifmu.',
        title: 'Pengingat Nabung',
        onTap: () {
          if (!mounted) return;
          Navigator.push(
            context,
            MaterialPageRoute(builder: (_) => const GoalsScreen()),
          );
        },
      );
    } catch (e) {
      debugPrint('[Dashboard] checkGoalReminder error: $e');
    }
  }

  Future<void> _checkAdminNotifications() async {
    if (!mounted) return;
    // Polling global NotificationService sudah menampilkan notifikasi sistem;
    // jangan tampilkan banner kedua agar tidak dobel.
    if (NotificationService.instance.isPolling) return;
    try {
      final list = await ApiService.fetchNotifications();
      if (!mounted || list.isEmpty) return;

      // Tampilkan notifikasi baru yang belum dibaca (termasuk dari admin).
      final unread = list.where((n) {
        final isRead = n['is_read'] == true || n['is_read'] == 1;
        return !isRead;
      }).toList();
      if (unread.isEmpty) return;

      final prefs = await SharedPreferences.getInstance();
      final key = 'last_notified_notification_id_v2_${ApiService.accountStorageKey}';
      final lastId = prefs.getInt(key) ?? 0;

      final newOnes = unread.where((n) {
        final id = (n['id'] as num?)?.toInt() ?? 0;
        return id > lastId;
      }).toList()
        ..sort((a, b) {
          final idA = (a['id'] as num?)?.toInt() ?? 0;
          final idB = (b['id'] as num?)?.toInt() ?? 0;
          return idB.compareTo(idA);
        });
      if (newOnes.isEmpty) return;

      final latest = newOnes.first;
      final latestId = (latest['id'] as num?)?.toInt() ?? lastId;

      if (!mounted) return;
      final title = (latest['title'] ?? 'Notifikasi').toString();
      final message = (latest['message'] ?? '').toString();
      NotificationHelper.showTopNotification(
        context,
        message,
        title: title,
        onTap: () {
          if (!mounted) return;
          Navigator.push(
            context,
            MaterialPageRoute(builder: (_) => const NotificationScreen()),
          );
        },
      );
      await prefs.setInt(key, latestId);
    } catch (e) {
      debugPrint('[Dashboard] checkAdminNotifications error: $e');
    }
  }

  Future<void> _loadBalanceVisibility() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      if (!mounted) return;
      setState(() {
        _hideBalance = prefs.getBool('security_hide_balance') ?? false;
      });
    } catch (_) {}
  }

  Future<void> _toggleBalanceVisibility() async {
    final next = !_hideBalance;
    setState(() => _hideBalance = next);
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool('security_hide_balance', next);
    } catch (_) {}
  }

  String _formatCurrency(num value) {
    final int intVal = value.round();
    return intVal.toString().replaceAllMapped(
        RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (Match m) => '${m[1]}.');
  }

  @override
  Widget build(BuildContext context) {
    // Pastikan polling tetap aktif meski widget di-hot reload.
    if (_notificationTimer == null) {
      _notificationTimer = Timer.periodic(
        const Duration(seconds: 10),
        (_) {
          _checkAdminNotifications();
          _checkGoalReminder();
        },
      );
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _checkAdminNotifications();
        _checkGoalReminder();
      });
    }

    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: SingleChildScrollView(
          physics: const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics()),
          padding: const EdgeInsets.symmetric(horizontal: 20.0, vertical: 12.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // 1. Header (Profil & Tagline MoneyMate)
              _buildHeader(context),
              const SizedBox(height: 12),

              // 2. Card Total Saldo Aktif
              _buildSaldoCard(context),
              const SizedBox(height: 12),

              // 3. Quick Action Buttons (Catat, Struk, Budget, Goals)
              _buildQuickActions(context),
              const SizedBox(height: 12),

              // 4. Insight Keuanganmu (Banner AI)
              _buildInsightCard(context),
              const SizedBox(height: 10),

              // 5. Pencapaian Goals
              _buildGoalsCard(context),
              const SizedBox(height: 10),

              // 6. Transaksi Terakhir
              _buildRecentTransactionsCard(context),
              const SizedBox(height: 12),
            ],
          ),
        ),
      ),
      // bottomNavigationBar dihapus dari sini agar navigation bar tidak double
    );
  }

  // --- WIDGET HELPER ---

  Widget _buildHeader(BuildContext context) {
    final auth = Provider.of<AuthProvider>(context);
    final displayName = auth.userNickname.isNotEmpty
        ? auth.userNickname
        : (auth.userName.isNotEmpty && auth.userName != 'Guest' ? auth.userName : 'Pengguna');
    final avatarLetter = auth.userInitial;

    return Row(
      children: [
        UserAvatar(
          size: 44,
          avatarUrl: auth.avatarUrl,
          initial: avatarLetter,
          backgroundColor: AppColors.primary,
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Halo,',
                style: TextStyle(color: Colors.grey, fontSize: 13),
              ),
              Text(
                displayName,
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 18,
                  color: Colors.black87,
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
        ),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: Colors.grey.shade300),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.circle, color: Colors.green, size: 8),
              const SizedBox(width: 6),
              Text(
                'MoneyMate',
                style: TextStyle(
                  fontWeight: FontWeight.w600,
                  fontSize: 12,
                  color: AppColors.primary,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(width: 8),
        MinTapTarget(
          tooltip: 'Notifikasi',
          onTap: () {
            Navigator.push(context, MaterialPageRoute(builder: (context) => const NotificationScreen()));
          },
          child: Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(color: Colors.grey.shade300),
              color: Colors.white,
            ),
            child: const Icon(Icons.notifications_none, size: 20, color: Colors.black87),
          ),
        ),
      ],
    );
  }

  Widget _buildSaldoCard(BuildContext context) {
    final auth = Provider.of<AuthProvider>(context);
    final saldoFormatted = _formatCurrency(auth.saldo);

    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [AppColors.primary, AppColors.primary.withValues(alpha: 0.85)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(24),
      ),
      child: Stack(
        children: [
          // Background Decor Watermark "M"
          Positioned(
            right: -10,
            bottom: -20,
            child: Text(
              'M',
              style: TextStyle(
                fontSize: 160,
                fontWeight: FontWeight.bold,
                color: Colors.white.withValues(alpha: 0.05),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(20.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Row(
                        children: [
                          const Flexible(
                            child: Text(
                              'TOTAL SALDO AKTIF',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                color: Colors.white70,
                                fontSize: 11,
                                letterSpacing: 1,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                          const SizedBox(width: 4),
                          MinTapTarget(
                            tooltip: _hideBalance
                                ? 'Tampilkan saldo'
                                : 'Sembunyikan saldo',
                            onTap: _toggleBalanceVisibility,
                            child: Icon(
                              _hideBalance
                                  ? Icons.visibility_off_outlined
                                  : Icons.visibility_outlined,
                              color: Colors.white70,
                              size: 16,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    MinTapTarget(
                      tooltip: 'Lihat rincian laporan',
                      borderRadius: BorderRadius.circular(12),
                      onTap: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(builder: (context) => const LaporanScreen()),
                        );
                      },
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.2),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Row(
                          children: const [
                            Text(
                              'Lihat Rincian',
                              style: TextStyle(color: Colors.white, fontSize: 11),
                            ),
                            Icon(Icons.chevron_right, color: Colors.white, size: 14),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Text(
                          _hideBalance ? 'Rp ••••••' : 'Rp $saldoFormatted',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 24,
                            fontWeight: FontWeight.bold,
                          ),
                          maxLines: 1,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    MinTapTarget(
                      tooltip: 'Tambah saldo',
                      borderRadius: BorderRadius.circular(20),
                      onTap: () async {
                        // Memanggil Bottom Sheet Penyesuaian Saldo
                        await AdjustBalanceBottomSheet.show(context, isAdd: true);
                      },
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 12, vertical: 6),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: const [
                            Icon(Icons.add, size: 14, color: AppColors.primary),
                            SizedBox(width: 4),
                            Text(
                              'Tambah',
                              style: TextStyle(
                                color: AppColors.primary,
                                fontWeight: FontWeight.bold,
                                fontSize: 12,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                const Divider(color: Colors.white24, height: 1),
                const SizedBox(height: 12),
                GestureDetector(
                  onTap: () {
                    Navigator.push(
                      context,
                      MaterialPageRoute(builder: (context) => const BudgetScreen()),
                    );
                  },
                  child: Container(
                    constraints: const BoxConstraints(minHeight: 44),
                    color: Colors.transparent,
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'Sisa Budget Bulan Ini',
                                style: TextStyle(color: Colors.white70, fontSize: 11),
                              ),
                              const SizedBox(height: 2),
                              FittedBox(
                                fit: BoxFit.scaleDown,
                                alignment: Alignment.centerLeft,
                                child: Text(
                                  'Rp ${_formatCurrency(auth.sisaBudget)}',
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontWeight: FontWeight.bold,
                                    fontSize: 13,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildQuickActions(BuildContext context) {
    final actions = [
      {'icon': Icons.track_changes, 'label': 'Budget', 'color': AppColors.primary},
      {
        'icon': Icons.emoji_events_outlined,
        'label': 'Goals',
        'color': AppColors.primary,
      },
      {
        'icon': Icons.smart_toy_outlined,
        'label': 'Chat AI',
        'color': AppColors.primary,
      },
      {
        'icon': Icons.add_circle_outline_rounded,
        'label': 'Setor',
        'color': AppColors.primary,
      },
      {
        'icon': Icons.remove_circle_outline_rounded,
        'label': 'Tarik',
        'color': AppColors.primary,
      },
    ];

    return Row(
      children: actions.map((item) {
        return Expanded(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 2),
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: () async {
                final auth = Provider.of<AuthProvider>(context, listen: false);
                final label = item['label']?.toString() ?? '';

                if (label == 'Setor' || label == 'Tarik') {
                  final changed = await AdjustBalanceBottomSheet.show(
                    context,
                    isAdd: label == 'Setor',
                  );
                  if (changed == true && mounted) {
                    await auth.refreshFinance();
                  }
                } else if (label == 'Goals') {
                  await Navigator.push(
                    context,
                    MaterialPageRoute(builder: (context) => const GoalsScreen()),
                  );
                  if (mounted) {
                    await auth.refreshFinance();
                  }
                } else if (label == 'Budget') {
                  await Navigator.push(
                    context,
                    MaterialPageRoute(builder: (context) => const BudgetScreen()),
                  );
                  if (mounted) {
                    await auth.refreshFinance();
                  }
                } else if (label == 'Chat AI') {
                  await Navigator.push(
                    context,
                    MaterialPageRoute(builder: (context) => const AiChatScreen()),
                  );
                  if (mounted) {
                    await auth.refreshFinance();
                    if (mounted) {
                      setState(() {
                        _goalsFuture = ApiService.fetchGoals();
                      });
                    }
                  }
                }
              },
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 48,
                    height: 48,
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(14),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withOpacity(0.03),
                          blurRadius: 10,
                          offset: const Offset(0, 4),
                        )
                      ],
                    ),
                    child: Icon(
                      item['icon'] as IconData,
                      color: item['color'] as Color? ?? AppColors.primary,
                      size: 22,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    item['label']?.toString() ?? '',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 11,
                      color: Colors.black87,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      }).toList(),
    );
  }

  Map<String, double> _expensesByCategory(
    List<Map<String, dynamic>> transactions,
    DateTime start,
    DateTime end,
  ) {
    final result = <String, double>{};
    for (final tx in transactions) {
      final isExpense =
          tx['isExpense'] == true || tx['type']?.toString().toLowerCase() == 'expense';
      if (!isExpense) continue;

      final date = DateTime.tryParse(tx['date']?.toString() ?? '');
      if (date == null) continue;
      if (date.isBefore(start) || date.isAfter(end)) continue;

      final amount = (tx['amount'] is num)
          ? (tx['amount'] as num).toDouble()
          : double.tryParse(tx['amount']?.toString() ?? '0') ?? 0;
      final category =
          tx['category']?.toString() ?? tx['title']?.toString() ?? 'Lainnya';
      result[category] = (result[category] ?? 0) + amount;
    }
    return result;
  }

  String _buildInsightText(AuthProvider auth) {
    final now = DateTime.now();
    final current = _expensesByCategory(
      auth.transactions,
      DateTime(now.year, now.month, 1),
      DateTime(now.year, now.month + 1, 0),
    );
    final previous = _expensesByCategory(
      auth.transactions,
      DateTime(now.year, now.month - 1, 1),
      DateTime(now.year, now.month, 0),
    );

    if (current.isEmpty) {
      return 'Belum ada pengeluaran bulan ini. Catat transaksi agar MoneyMate bisa '
          'menganalisis pola pengeluaranmu.';
    }

    final top = current.entries.reduce((a, b) => a.value >= b.value ? a : b);
    final previousAmount = previous[top.key] ?? 0;
    final String trend;
    if (previousAmount <= 0) {
      trend = 'bulan ini';
    } else {
      final change = ((top.value - previousAmount) / previousAmount) * 100;
      trend = change >= 0
          ? 'naik ${change.abs().toStringAsFixed(0)}% dari bulan lalu'
          : 'turun ${change.abs().toStringAsFixed(0)}% dari bulan lalu';
    }

    return 'Pengeluaran terbesar bulan ini ada di ${top.key} '
        '(${CurrencyFormatter.formatRupiah(top.value)}), $trend. '
        'Sisa budget bulan ini ${CurrencyFormatter.formatRupiah(auth.sisaBudget)}.';
  }

  Widget _buildInsightCard(BuildContext context) {
    final auth = Provider.of<AuthProvider>(context);
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 6),
      decoration: BoxDecoration(
        color: const Color(0xFFFFF9F5),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFFFE0D0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(4),
                    decoration: BoxDecoration(
                      color: AppColors.secondary,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: const Icon(Icons.add, color: Colors.white, size: 16),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    'Insight Keuanganmu',
                    style: TextStyle(
                      fontWeight: FontWeight.bold,
                      color: AppColors.primary,
                      fontSize: 14,
                    ),
                  ),
                ],
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFECE0),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  'BARU',
                  style: TextStyle(
                    color: AppColors.secondary,
                    fontSize: 10,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            _buildInsightText(auth),
            style: const TextStyle(color: Colors.black87, fontSize: 12, height: 1.4),
          ),
          const SizedBox(height: 4),
          MinTapTarget(
            tooltip: 'Lihat solusi AI',
            onTap: () {
              Navigator.push(context, MaterialPageRoute(builder: (context) => const AiInsightScreen()));
            },
            child: Row(
              children: [
                Text(
                  'Lihat Solusi AI',
                  style: TextStyle(
                    color: AppColors.secondary,
                    fontWeight: FontWeight.bold,
                    fontSize: 12,
                  ),
                ),
                const SizedBox(width: 4),
                Icon(Icons.chevron_right, size: 16, color: AppColors.secondary),
              ],
            ),
          ),
        ],
      ),
    );
  }

  /// Ambil goal lalu taruh goal yang disematkan di urutan pertama supaya
  /// kartu "Pencapaian Goals" menampilkan pilihan pengguna.
  Future<List<Map<String, dynamic>>> _loadDashboardGoals() async {
    final goals = await ApiService.fetchGoals();
    final pinnedId = await ApiService.getPinnedGoalId();
    if (pinnedId != null && pinnedId.isNotEmpty) {
      final index = goals.indexWhere((goal) => goal['id']?.toString() == pinnedId);
      if (index > 0) {
        final pinned = goals.removeAt(index);
        goals.insert(0, pinned);
      }
    }
    return goals;
  }

  Widget _buildGoalsCard(BuildContext context) {
    return GestureDetector(
      onTap: () async {
        await Navigator.push(
          context,
          MaterialPageRoute(builder: (context) => const GoalsScreen()),
        );
        if (mounted) {
          setState(() {
            _goalsFuture = _loadDashboardGoals();
          });
        }
      },
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: const Color(0xFFF0E5D8)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Icon(Icons.flag_outlined,
                        color: AppColors.secondary, size: 20),
                    const SizedBox(width: 8),
                    const Text(
                      'Pencapaian Goals',
                      style: TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 14,
                        color: Colors.black87,
                      ),
                    ),
                  ],
                ),
                Row(
                  children: const [
                    Text(
                      'Lihat Semua',
                      style: TextStyle(color: Colors.grey, fontSize: 11),
                    ),
                    Icon(Icons.chevron_right, size: 14, color: Colors.grey),
                  ],
                ),
              ],
            ),
          const SizedBox(height: 8),
          FutureBuilder<List<Map<String, dynamic>>>(
            future: _goalsFuture,
            builder: (context, snapshot) {
              final goals = snapshot.data ?? [];
              if (snapshot.connectionState == ConnectionState.waiting) {
                return const Center(
                  child: Padding(
                    padding: EdgeInsets.all(12),
                    child: SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(strokeWidth: 2, color: AppColors.primary),
                    ),
                  ),
                );
              }

              if (goals.isEmpty) {
                return Container(
                  width: double.infinity,
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
                  decoration: BoxDecoration(
                    color: AppColors.background,
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: AppColors.primary.withOpacity(0.1),
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(Icons.flag_outlined, color: AppColors.primary, size: 20),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: const [
                            Text(
                              'Belum Ada Goals Aktif',
                              style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Colors.black87),
                            ),
                            SizedBox(height: 2),
                            Text(
                              'Ketuk untuk membuat target tabungan impianmu!',
                              style: TextStyle(fontSize: 11, color: Colors.grey),
                            ),
                          ],
                        ),
                      ),
                      const Icon(Icons.add_circle_outline, color: AppColors.primary, size: 20),
                    ],
                  ),
                );
              }

              final firstGoal = goals.first;
              final double collected = double.tryParse('${firstGoal['current_amount'] ?? 0}') ?? 0.0;
              final double target = double.tryParse('${firstGoal['target_amount'] ?? 1}') ?? 1.0;
              final double pct = target > 0 ? (collected / target).clamp(0.0, 1.0) : 0.0;
              final String title = firstGoal['title'] ?? 'Target Tabungan';

              return Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppColors.background,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Column(
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Row(
                          children: [
                            const Text('🎯 ', style: TextStyle(fontSize: 14)),
                            Text(
                              title,
                              style: const TextStyle(
                                fontWeight: FontWeight.bold,
                                fontSize: 13,
                              ),
                            ),
                          ],
                        ),
                        Text(
                          '${(pct * 100).round()}%',
                          style: const TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 13,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(10),
                      child: LinearProgressIndicator(
                        value: pct,
                        minHeight: 8,
                        backgroundColor: const Color(0xFFEFE8DF),
                        valueColor: AlwaysStoppedAnimation<Color>(AppColors.primary),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Rp ${collected.round()} / Rp ${target.round()}',
                          style: const TextStyle(
                            fontSize: 11,
                            color: Colors.black87,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                        Text(
                          firstGoal['deadline'] != null ? 'Batas: ${firstGoal['deadline']}' : 'Aktif',
                          style: const TextStyle(fontSize: 10, color: Colors.grey),
                        ),
                      ],
                    ),
                  ],
                ),
              );
            },
          ),
        ],
      ),
    ),
  );
}

  IconData _getCategoryIcon(String category) {
    switch (category.toLowerCase()) {
      case 'gaji':
        return Icons.work_outline;
      case 'bonus':
        return Icons.card_giftcard_outlined;
      case 'freelance':
        return Icons.chair_outlined;
      case 'beasiswa':
        return Icons.school_outlined;
      case 'makanan & minuman':
      case 'restoran':
        return Icons.restaurant_outlined;
      case 'transportasi':
        return Icons.directions_car_outlined;
      case 'belanja':
        return Icons.shopping_bag_outlined;
      case 'tagihan':
      case 'tagihan & utilitas':
        return Icons.receipt_outlined;
      case 'kesehatan':
        return Icons.medical_services_outlined;
      case 'pendidikan':
        return Icons.menu_book_outlined;
      case 'hiburan':
      case 'hiburan & nongkrong':
        return Icons.movie_creation_outlined;
      default:
        return Icons.account_balance_wallet_outlined;
    }
  }

  String _formatTransactionDate(String? raw) {
    final parsed = DateTime.tryParse(raw ?? '');
    if (parsed == null) return '';

    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final date = DateTime(parsed.year, parsed.month, parsed.day);
    if (date == today) return 'Hari Ini';
    if (date == today.subtract(const Duration(days: 1))) return 'Kemarin';

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return '${date.day} ${months[date.month - 1]} ${date.year}';
  }

  Widget _buildRecentTransactionsCard(BuildContext context) {
    final auth = Provider.of<AuthProvider>(context);
    final List<Map<String, dynamic>> transactions = auth.transactions.take(3).map((tx) {
      final isExpense = tx['isExpense'] == true || tx['type']?.toString().toLowerCase() == 'expense';
      final amt = (tx['amount'] is num)
          ? (tx['amount'] as num).round()
          : (double.tryParse(tx['amount']?.toString() ?? '0')?.round() ?? 0);
      final formattedAmt = NumberFormat('#,###', 'id_ID').format(amt).replaceAll(',', '.');
      final String cat = tx['category']?.toString() ?? tx['title']?.toString() ?? 'Transaksi';
      final String name = tx['name']?.toString().trim() ?? '';
      final String? cleanNote = cleanTransactionNote(tx['note']);
      final String note =
          cleanNote ?? (isExpense ? 'Pengeluaran' : 'Pemasukan');
      return {
        'icon': _getCategoryIcon(cat),
        'title': name.isNotEmpty ? name : cat,
        'subtitle': name.isNotEmpty
            ? (note.isNotEmpty && note != cat ? '$cat • $note' : cat)
            : note,
        'amount': '${isExpense ? '- ' : '+ '}Rp $formattedAmt',
        'time': _formatTransactionDate(tx['date']?.toString()),
        'isExpense': isExpense,
        'bgColor': isExpense ? const Color(0xFFFFF0E6) : const Color(0xFFE8F8F0),
        'iconColor': isExpense ? AppColors.secondary : Colors.teal,
      };
    }).toList();

    return Container(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFF0E5D8)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Transaksi Terakhir',
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 14,
                  color: Colors.black87,
                ),
              ),
              MinTapTarget(
                tooltip: 'Lihat semua transaksi',
                onTap: () {
                  Navigator.push(
                    context,
                    MaterialPageRoute(builder: (context) => const TransactionScreen(showBackButton: true)),
                  );
                },
                child: Row(
                  children: const [
                    Text(
                      'Lihat Semua',
                      style: TextStyle(color: Colors.grey, fontSize: 11),
                    ),
                    Icon(Icons.chevron_right, size: 14, color: Colors.grey),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 2),
          if (transactions.isEmpty)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 12),
              child: Row(
                children: [
                  Icon(Icons.receipt_long_outlined, size: 18, color: Colors.grey),
                  SizedBox(width: 8),
                  Text(
                    'Belum ada transaksi.',
                    style: TextStyle(fontSize: 12, color: Colors.grey),
                  ),
                ],
              ),
            )
          else
          ListView.separated(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: transactions.length,
            separatorBuilder: (context, index) =>
                const Divider(color: Colors.black12, height: 10),
            itemBuilder: (context, index) {
              final item = transactions[index];
              return Row(
                children: [
                  Container(
                    width: 42,
                    height: 42,
                    decoration: BoxDecoration(
                      color: item['bgColor'] as Color,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Icon(
                      item['icon'] as IconData,
                      color: item['iconColor'] as Color,
                      size: 20,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          item['title']?.toString() ?? '',
                          style: const TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 13,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          item['subtitle']?.toString() ?? '',
                          style: const TextStyle(
                            fontSize: 11,
                            color: Colors.grey,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        item['amount']?.toString() ?? '',
                        style: TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 13,
                          color: (item['isExpense'] as bool)
                              ? AppColors.secondary
                              : Colors.teal,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        item['time']?.toString() ?? '',
                        style: const TextStyle(
                          fontSize: 10,
                          color: Colors.grey,
                        ),
                      ),
                    ],
                  ),
                ],
              );
            },
          ),
        ],
      ),
    );
  }
}
