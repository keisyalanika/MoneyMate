import 'package:flutter/material.dart';
import '../utils/theme.dart';
import '../services/api_service.dart';
import '../services/draft_goal_service.dart';
import 'add_goal_screen.dart';
import 'goal_detail_screen.dart';
import 'notification_screen.dart';
import '../widgets/accessible_touch.dart';

class GoalsScreen extends StatefulWidget {
  const GoalsScreen({super.key});

  @override
  State<GoalsScreen> createState() => _GoalsScreenState();
}

class _GoalsScreenState extends State<GoalsScreen> {
  List<Map<String, dynamic>> _goals = [];
  List<Map<String, dynamic>> _draftGoals = [];
  bool _isLoading = true;
  int _selectedFilterIndex = 0; // 0: Semua, 1: Berjalan, 2: Tercapai, 3: Draf
  bool _showTutorial = true; // Tutorial banner untuk V2 Usability
  String? _pinnedGoalId;

  @override
  void initState() {
    super.initState();
    _loadGoals();
  }

  Future<void> _loadGoals() async {
    if (!mounted) return;
    setState(() => _isLoading = true);
    final data = await ApiService.fetchGoals();
    final drafts = await DraftGoalService.getDraftGoals();
    final pinned = await ApiService.getPinnedGoalId();
    if (mounted) {
      setState(() {
        _goals = data;
        _draftGoals = drafts;
        _pinnedGoalId = pinned;
        _isLoading = false;
      });
    }
  }

  Future<void> _togglePin(Map<String, dynamic> goal) async {
    final goalId = goal['id']?.toString() ?? '';
    if (goalId.isEmpty) return;

    final isPinned = _pinnedGoalId == goalId;
    await ApiService.setPinnedGoalId(isPinned ? null : goalId);
    if (!mounted) return;
    setState(() {
      _pinnedGoalId = isPinned ? null : goalId;
    });
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          isPinned
              ? 'Goal dilepas dari dashboard.'
              : 'Goal disematkan ke dashboard.',
        ),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  Future<void> _openDraft(Map<String, dynamic> draft) async {
    final result = await Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => AddGoalScreen(initialDraft: draft),
      ),
    );
    if (result == true) {
      _loadGoals();
    }
  }

  Future<void> _deleteDraft(String draftId, String title) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: const Text('Hapus Draf Goal?', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
        content: Text('Draf impian "$title" akan dihapus secara permanen.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Batal', style: TextStyle(color: AppColors.textMuted)),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFFDC2626),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
            ),
            child: const Text('Hapus', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );

    if (confirm == true) {
      await DraftGoalService.deleteDraftGoal(draftId);
      _loadGoals();
    }
  }

  String _formatRp(double amount) {
    final int val = amount.round();
    final String s = val.toString();
    final StringBuffer sb = StringBuffer();
    int count = 0;
    for (int i = s.length - 1; i >= 0; i--) {
      sb.write(s[i]);
      count++;
      if (count % 3 == 0 && i != 0) {
        sb.write('.');
      }
    }
    return 'Rp ${sb.toString().split('').reversed.join('')}';
  }

  IconData _getGoalIcon(dynamic iconName) {
    switch (iconName?.toString().toLowerCase()) {
      case 'laptop':
        return Icons.laptop_mac;
      case 'flight':
        return Icons.flight_takeoff;
      case 'car':
        return Icons.directions_car;
      case 'home':
        return Icons.home;
      case 'savings':
        return Icons.savings;
      case 'diamond':
        return Icons.diamond;
      case 'education':
        return Icons.school;
      default:
        return Icons.flag;
    }
  }

  String _formatDeadlineDisplay(dynamic deadline) {
    if (deadline == null) return '';
    try {
      final dt = DateTime.parse(deadline.toString());
      const months = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
      ];
      return '${dt.day} ${months[dt.month - 1]} ${dt.year}';
    } catch (_) {
      return deadline.toString().split('T').first;
    }
  }

  DateTime? _parseGoalDeadline(dynamic deadline) {
    if (deadline == null) return null;
    final raw = deadline.toString().trim();
    if (raw.isEmpty || raw == 'null') return null;
    final parsed = DateTime.tryParse(raw);
    if (parsed == null) return null;
    return DateTime(parsed.year, parsed.month, parsed.day);
  }

  bool _isGoalDone(Map<String, dynamic> goal) {
    final flag = goal['is_completed'];
    if (flag == 1 || flag == true || flag?.toString() == '1') return true;
    final collected = double.tryParse('${goal['current_amount'] ?? 0}') ?? 0.0;
    final target = double.tryParse('${goal['target_amount'] ?? 0}') ?? 0.0;
    return target > 0 && collected >= target;
  }

  int _overdueDays(Map<String, dynamic> goal) {
    final deadline = _parseGoalDeadline(goal['deadline']);
    if (deadline == null) return 0;
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final diff = today.difference(deadline).inDays;
    return diff > 0 ? diff : 0;
  }

  bool _isGoalOverdue(Map<String, dynamic> goal) {
    if (_isGoalDone(goal)) return false;
    return _overdueDays(goal) > 0;
  }

  Future<void> _editDeadline(Map<String, dynamic> goal) async {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final current = _parseGoalDeadline(goal['deadline']);
    final initialDate =
        (current != null && current.isAfter(today)) ? current : today.add(const Duration(days: 1));

    final picked = await showDatePicker(
      context: context,
      initialDate: initialDate,
      firstDate: today,
      lastDate: DateTime(2101),
      helpText: 'ATUR TENGGAT GOAL',
      cancelText: 'BATAL',
      confirmText: 'SIMPAN',
      builder: (context, child) {
        return Theme(
          data: Theme.of(context).copyWith(
            colorScheme: const ColorScheme.light(
              primary: AppColors.primaryBrown,
              onPrimary: Colors.white,
              onSurface: AppColors.textDark,
            ),
          ),
          child: child!,
        );
      },
    );
    if (picked == null) return;

    final formatted =
        '${picked.year}-${picked.month.toString().padLeft(2, '0')}-${picked.day.toString().padLeft(2, '0')}';
    final updated = await ApiService.updateGoal(goal['id'], {'deadline': formatted});
    if (!mounted) return;
    if (updated == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(ApiService.lastGoalError ?? 'Gagal memperbarui tenggat goal.'),
          behavior: SnackBarBehavior.floating,
        ),
      );
      return;
    }
    setState(() {
      final idx = _goals.indexWhere(
        (g) => g['id']?.toString() == goal['id']?.toString(),
      );
      if (idx >= 0) {
        _goals[idx] = Map<String, dynamic>.from(_goals[idx])..addAll(updated);
        _goals[idx]['deadline'] = formatted;
      }
    });
    _loadGoals();
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Tenggat goal berhasil diperbarui.'),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final double totalCollected = _goals.fold<double>(
      0,
      (sum, g) => sum + (double.tryParse('${g['current_amount'] ?? 0}') ?? 0),
    );
    final double totalTarget = _goals.fold<double>(
      0,
      (sum, g) => sum + (double.tryParse('${g['target_amount'] ?? 0}') ?? 0),
    );
    final double progressPercent = totalTarget > 0 ? (totalCollected / totalTarget).clamp(0.0, 1.0) : 0.0;
    final int activeCount = _goals.where((g) => !_isGoalDone(g)).length;
    final int completedCount = _goals.length - activeCount;

    return Scaffold(
      backgroundColor: const Color(0xFFFDFBF7),
      appBar: AppBar(
        backgroundColor: const Color(0xFFFDFBF7),
        elevation: 0,
        scrolledUnderElevation: 0,
        leading: IconButton(
          tooltip: 'Kembali',
          icon: const Icon(Icons.arrow_back, color: AppColors.textDark),
          onPressed: () => Navigator.pop(context),
        ),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: const [
            Row(
              children: [
                Icon(Icons.circle, size: 8, color: AppColors.primaryBrown),
                SizedBox(width: 4),
                Text('MONEYMATE WEALTH', style: TextStyle(color: AppColors.textMuted, fontSize: 10, letterSpacing: 1, fontWeight: FontWeight.bold)),
              ],
            ),
            Text(
              'Pencapaian Goals',
              style: TextStyle(color: AppColors.textDark, fontWeight: FontWeight.bold, fontSize: 22),
            ),
          ],
        ),
        actions: [
          Container(
            margin: const EdgeInsets.only(right: 8),
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(color: const Color(0xFFEBE6DF)),
            ),
            child: IconButton(
              tooltip: 'Muat ulang',
              icon: const Icon(Icons.refresh, color: AppColors.textDark, size: 20),
              onPressed: _loadGoals,
            ),
          ),
          Container(
            margin: const EdgeInsets.only(right: 16),
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(color: const Color(0xFFEBE6DF)),
            ),
            child: IconButton(
              tooltip: 'Notifikasi',
              icon: const Icon(Icons.notifications_none, color: AppColors.textDark, size: 20),
              onPressed: () {
                Navigator.push(context, MaterialPageRoute(builder: (context) => const NotificationScreen()));
              },
            ),
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: AppColors.primaryBrown))
          : RefreshIndicator(
              onRefresh: _loadGoals,
              color: AppColors.primaryBrown,
              child: SingleChildScrollView(
                physics: const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics()),
                padding: const EdgeInsets.all(20),
                child: Column(
                  children: [
                    // Tutorial / Onboarding Tooltip Card (Berdasarkan hasil usability testing V1)
                    if (_showTutorial)
                      Container(
                        margin: const EdgeInsets.only(bottom: 16),
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFFF7ED),
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: const Color(0xFFFED7AA)),
                        ),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              padding: const EdgeInsets.all(8),
                              decoration: const BoxDecoration(
                                color: Color(0xFFF97316),
                                shape: BoxShape.circle,
                              ),
                              child: const Icon(Icons.lightbulb_outline, color: Colors.white, size: 18),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      const Text(
                                        'Panduan Singkat Fitur Goals',
                                        style: TextStyle(
                                          fontWeight: FontWeight.bold,
                                          fontSize: 12,
                                          color: Color(0xFF9A3412),
                                        ),
                                      ),
                                      MinTapTarget(
                                        tooltip: 'Tutup panduan',
                                        onTap: () => setState(() => _showTutorial = false),
                                        child: const Icon(Icons.close, size: 16, color: Color(0xFF9A3412)),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 4),
                                  const Text(
                                    '1. Tekan "+ Buat Goal" di bawah untuk menentukan target tabungan baru.\n2. Tap kartu impianmu untuk melihat rincian progres atau menabung dana.\n3. Pantau status otomatis "On Track" hingga impian tercapai!',
                                    style: TextStyle(fontSize: 11, color: Color(0xFF7C2D12), height: 1.35),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),

                    // Top Summary Card (Live Dynamic)
                    Container(
                      padding: const EdgeInsets.all(20),
                      decoration: BoxDecoration(
                        color: AppColors.primaryBrown,
                        borderRadius: BorderRadius.circular(24),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                                decoration: BoxDecoration(
                                  color: Colors.white.withOpacity(0.1),
                                  borderRadius: BorderRadius.circular(16),
                                ),
                                child: const Text('Total Tabungan Terkumpul', style: TextStyle(color: Colors.white, fontSize: 10)),
                              ),
                              Text('$activeCount Aktif • $completedCount Selesai', style: const TextStyle(color: Colors.white70, fontSize: 10)),
                            ],
                          ),
                          const SizedBox(height: 16),
                          Text(
                            _formatRp(totalCollected),
                            style: const TextStyle(color: Colors.white, fontSize: 28, fontWeight: FontWeight.bold),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'dari total komitmen target ${_formatRp(totalTarget)}',
                            style: const TextStyle(color: Colors.white70, fontSize: 11),
                          ),
                          const SizedBox(height: 20),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              const Text('Progres Keseluruhan', style: TextStyle(color: Colors.white, fontSize: 12)),
                              Text(
                                '${(progressPercent * 100).toStringAsFixed(1)}%',
                                style: const TextStyle(color: Color(0xFFFFD54F), fontSize: 12, fontWeight: FontWeight.bold),
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Stack(
                            children: [
                              Container(height: 6, decoration: BoxDecoration(color: Colors.black.withOpacity(0.3), borderRadius: BorderRadius.circular(3))),
                              LayoutBuilder(
                                builder: (context, constraints) {
                                  return Container(
                                    width: constraints.maxWidth * progressPercent,
                                    height: 6,
                                    decoration: BoxDecoration(
                                      color: const Color(0xFFFFD54F),
                                      borderRadius: BorderRadius.circular(3),
                                    ),
                                  );
                                },
                              ),
                            ],
                          ),
                          const SizedBox(height: 16),
                          Container(
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: Colors.white.withOpacity(0.05),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: Colors.white.withOpacity(0.1)),
                            ),
                            child: Row(
                              children: [
                                Container(
                                  padding: const EdgeInsets.all(6),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFFFD54F).withOpacity(0.2),
                                    shape: BoxShape.circle,
                                  ),
                                  child: const Icon(Icons.bolt, color: Color(0xFFFFD54F), size: 16),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Text(
                                    _goals.isEmpty
                                        ? 'Mulai rencanakan impian finansialmu dengan membuat target tabungan baru!'
                                        : 'Pertahankan kebiasaan menabung rutin untuk mencapai target lebih cepat.',
                                    style: const TextStyle(color: Colors.white, fontSize: 10, height: 1.4),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 20),

                    // Filter Chips (Interaktif)
                    SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        children: [
                          _buildFilterChip('Semua (${_goals.length + _draftGoals.length})', _selectedFilterIndex == 0, () {
                            setState(() => _selectedFilterIndex = 0);
                          }),
                          const SizedBox(width: 8),
                          _buildFilterChip('Sedang Berjalan ($activeCount)', _selectedFilterIndex == 1, () {
                            setState(() => _selectedFilterIndex = 1);
                          }),
                          const SizedBox(width: 8),
                          _buildFilterChip('Tercapai ($completedCount)', _selectedFilterIndex == 2, () {
                            setState(() => _selectedFilterIndex = 2);
                          }),
                          const SizedBox(width: 8),
                          _buildFilterChip('Draf (${_draftGoals.length})', _selectedFilterIndex == 3, () {
                            setState(() => _selectedFilterIndex = 3);
                          }),
                        ],
                      ),
                    ),
                    const SizedBox(height: 20),

                    // Goals List or Empty State
                    Builder(builder: (context) {
                      // Jika filter khusus Draf (Index 3)
                      if (_selectedFilterIndex == 3) {
                        if (_draftGoals.isEmpty) {
                          return Container(
                            width: double.infinity,
                            padding: const EdgeInsets.all(32),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(24),
                              border: Border.all(color: const Color(0xFFF0E5D8)),
                            ),
                            child: Column(
                              children: [
                                Container(
                                  padding: const EdgeInsets.all(16),
                                  decoration: const BoxDecoration(
                                    color: Color(0xFFFEF3C7),
                                    shape: BoxShape.circle,
                                  ),
                                  child: const Icon(Icons.bookmark_outline, color: Color(0xFFD97706), size: 36),
                                ),
                                const SizedBox(height: 14),
                                const Text(
                                  'Belum Ada Draf Target',
                                  style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: AppColors.textDark),
                                ),
                                const SizedBox(height: 6),
                                const Text(
                                  'Simpan impianmu sebagai draf saat mengisi form agar perencanaannya tersimpan dan dapat dilanjutkan kapan saja.',
                                  textAlign: TextAlign.center,
                                  style: TextStyle(fontSize: 11, color: AppColors.textMuted, height: 1.4),
                                ),
                              ],
                            ),
                          );
                        }
                        return Column(
                          children: _draftGoals.map((d) => _buildDraftGoalItem(context: context, draft: d)).toList(),
                        );
                      }

                      final filteredGoals = _goals.where((g) {
                        final bool isDone = _isGoalDone(g);
                        if (_selectedFilterIndex == 1) return !isDone;
                        if (_selectedFilterIndex == 2) return isDone;
                        return true;
                      }).toList();

                      final bool isAllTab = _selectedFilterIndex == 0;
                      final bool isEmpty = filteredGoals.isEmpty && (!isAllTab || _draftGoals.isEmpty);

                      if (isEmpty) {
                        return Container(
                          padding: const EdgeInsets.all(32),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(24),
                            border: Border.all(color: const Color(0xFFF0E5D8)),
                          ),
                          child: Column(
                            children: [
                              Container(
                                padding: const EdgeInsets.all(16),
                                decoration: const BoxDecoration(
                                  color: Color(0xFFFAF4F0),
                                  shape: BoxShape.circle,
                                ),
                                child: const Icon(Icons.emoji_events_outlined, color: AppColors.primaryBrown, size: 36),
                              ),
                              const SizedBox(height: 14),
                              const Text(
                                'Tidak Ada Target pada Kategori Ini',
                                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: AppColors.textDark),
                              ),
                              const SizedBox(height: 6),
                              const Text(
                                'Rencanakan tabungan impianmu seperti laptop baru, liburan, atau dana darurat dengan menekan tombol di bawah.',
                                textAlign: TextAlign.center,
                                style: TextStyle(fontSize: 11, color: AppColors.textMuted, height: 1.4),
                              ),
                            ],
                          ),
                        );
                      }

                      return Column(
                        children: [
                          if (isAllTab && _draftGoals.isNotEmpty) ...[
                            ..._draftGoals.map((d) => _buildDraftGoalItem(context: context, draft: d)),
                          ],
                          ...filteredGoals.map((g) {
                            final double collected = double.tryParse('${g['current_amount'] ?? 0}') ?? 0.0;
                            final double target = double.tryParse('${g['target_amount'] ?? 0}') ?? 1.0;
                            final double pct = target > 0 ? (collected / target).clamp(0.0, 1.0) : 0.0;
                            final double shortage = (target - collected).clamp(0.0, double.infinity);
                            final bool isDone = _isGoalDone(g);
                            final bool isOverdue = _isGoalOverdue(g);
                            final int overdueDays = _overdueDays(g);

                            final String statusText;
                            final Color statusColor;
                            final Color progressColor;
                            if (isDone) {
                              statusText = 'Tercapai';
                              statusColor = const Color(0xFF10B981);
                              progressColor = const Color(0xFF10B981);
                            } else if (isOverdue) {
                              statusText = 'Terlewat';
                              statusColor = const Color(0xFFDC2626);
                              progressColor = const Color(0xFFDC2626);
                            } else {
                              statusText = 'On Track';
                              statusColor = const Color(0xFFF59E0B);
                              progressColor = AppColors.primaryBrown;
                            }

                            final String subtitle;
                            if (isDone) {
                              subtitle = g['deadline'] != null
                                  ? 'Batas Waktu: ${_formatDeadlineDisplay(g['deadline'])}'
                                  : 'Target Tabungan Tercapai';
                            } else if (isOverdue) {
                              subtitle =
                                  'Batas Waktu: ${_formatDeadlineDisplay(g['deadline'])} • Terlewat $overdueDays hari';
                            } else if (g['deadline'] != null) {
                              subtitle = 'Batas Waktu: ${_formatDeadlineDisplay(g['deadline'])}';
                            } else {
                              subtitle = 'Target Tabungan Pribadi';
                            }

                            final String estimate;
                            if (isDone) {
                              estimate = 'Goal Selesai';
                            } else if (isOverdue) {
                              estimate = 'Tenggat terlewat $overdueDays hari';
                            } else {
                              estimate = 'Sedang Berjalan';
                            }

                            return Padding(
                              padding: const EdgeInsets.only(bottom: 16),
                              child: _buildGoalItem(
                                context: context,
                                goal: g,
                                category: isDone
                                    ? 'SELESAI'
                                    : (isOverdue ? 'TARGET TERLEWAT' : 'TARGET FINANSIAL'),
                                statusText: statusText,
                                statusColor: statusColor,
                                title: g['title'] ?? 'Goal',
                                subtitle: subtitle,
                                icon: _getGoalIcon(g['icon']),
                                collected: _formatRp(collected),
                                target: _formatRp(target),
                                shortage: shortage > 0 ? 'Kurang ${_formatRp(shortage)}' : 'Target Terpenuhi!',
                                percent: (pct * 100).round(),
                                estimate: estimate,
                                progressColor: progressColor,
                                isHeaderOrange: !isDone,
                                deadlineButtonLabel: isDone
                                    ? null
                                    : (isOverdue ? 'Atur Ulang Tenggat' : 'Atur Tenggat Waktu'),
                                onEditDeadline: isDone ? null : () => _editDeadline(g),
                              ),
                            );
                          }).toList(),
                        ],
                      );
                    }),
                  ],
                ),
              ),
            ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () async {
          final result = await Navigator.push(
            context,
            MaterialPageRoute(builder: (context) => const AddGoalScreen()),
          );
          if (result == true) {
            _loadGoals();
          }
        },
        backgroundColor: AppColors.primaryBrown,
        icon: const Icon(Icons.add, color: Colors.white),
        label: const Text('Buat Goal', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
      ),
    );
  }

  Widget _buildFilterChip(String label, bool isSelected, VoidCallback onTap) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        constraints: const BoxConstraints(minHeight: 44),
        alignment: Alignment.center,
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        decoration: BoxDecoration(
          color: isSelected ? AppColors.primaryBrown : Colors.white,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: isSelected ? AppColors.primaryBrown : const Color(0xFFEBE6DF)),
        ),
        child: Text(
          label,
          style: TextStyle(
            color: isSelected ? Colors.white : AppColors.textDark,
            fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
            fontSize: 12,
          ),
        ),
      ),
    );
  }

  Widget _buildDraftGoalItem({
    required BuildContext context,
    required Map<String, dynamic> draft,
  }) {
    final String title = draft['title'] ?? 'Draf Target Impian';
    final double target = double.tryParse('${draft['target_amount'] ?? 0}') ?? 0.0;
    final String deadlineStr = draft['deadline'] != null ? _formatDeadlineDisplay(draft['deadline']) : 'Belum diatur';

    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: const Color(0xFFFDE68A), width: 1.5),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.04),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        children: [
          // Header Card
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            decoration: const BoxDecoration(
              color: Color(0xFFFEF3C7),
              borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: const [
                    Icon(Icons.bookmark_outline, size: 16, color: Color(0xFFB45309)),
                    SizedBox(width: 6),
                    Text(
                      'DRAF TARGET • BELUM AKTIF',
                      style: TextStyle(
                        color: Color(0xFF92400E),
                        fontSize: 10,
                        letterSpacing: 1,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
                IconButton(
                  icon: const Icon(Icons.delete_outline, size: 18, color: Color(0xFFB45309)),
                  padding: EdgeInsets.zero,
                  constraints: const BoxConstraints(minWidth: 44, minHeight: 44),
                  tooltip: 'Hapus Draf',
                  onPressed: () => _deleteDraft(draft['id'] ?? '', title),
                ),
              ],
            ),
          ),

          // Body
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: const Color(0xFFFEF9C3),
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: Icon(_getGoalIcon(draft['icon']), color: const Color(0xFFB45309), size: 28),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            title,
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: AppColors.textDark),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Target: ${_formatRp(target)} • Batas: $deadlineStr',
                            style: const TextStyle(color: AppColors.textMuted, fontSize: 11),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                SizedBox(
                  width: double.infinity,
                  height: 44,
                  child: ElevatedButton.icon(
                    onPressed: () => _openDraft(draft),
                    icon: const Icon(Icons.edit_note, color: Colors.white, size: 18),
                    label: const Text(
                      'Lanjutkan & Aktifkan Goal',
                      style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13),
                    ),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.primaryBrown,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(21)),
                      elevation: 0,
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

  Widget _buildGoalItem({
    required BuildContext context,
    required Map<String, dynamic> goal,
    required String category,
    required String statusText,
    required Color statusColor,
    required String title,
    required String subtitle,
    required IconData icon,
    required String collected,
    required String target,
    required String shortage,
    required int percent,
    required String estimate,
    required Color progressColor,
    bool isHeaderOrange = false,
    String? deadlineButtonLabel,
    VoidCallback? onEditDeadline,
  }) {
    final isPinned = _pinnedGoalId == goal['id']?.toString();
    return GestureDetector(
      onTap: () async {
        await Navigator.push(
          context,
          MaterialPageRoute(
            builder: (context) => GoalDetailScreen(goal: goal),
          ),
        );
        if (mounted) _loadGoals();
      },
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(24),
          border: Border.all(color: const Color(0xFFF0E5D8)),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.02),
              blurRadius: 10,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Column(
          children: [
            // Header
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
              decoration: const BoxDecoration(
                color: AppColors.primaryBrown,
                borderRadius: BorderRadius.only(topLeft: Radius.circular(24), topRight: Radius.circular(24)),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      Icon(Icons.circle, size: 8, color: statusColor),
                      const SizedBox(width: 8),
                      Text(category, style: const TextStyle(color: Colors.white70, fontSize: 10, letterSpacing: 1, fontWeight: FontWeight.bold)),
                    ],
                  ),
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      IconButton(
                        padding: EdgeInsets.zero,
                        constraints: const BoxConstraints(minWidth: 40, minHeight: 40),
                        tooltip: isPinned ? 'Lepas dari dashboard' : 'Sematkan ke dashboard',
                        onPressed: () => _togglePin(goal),
                        icon: Icon(
                          isPinned ? Icons.push_pin : Icons.push_pin_outlined,
                          size: 18,
                          color: isPinned ? const Color(0xFFF59E0B) : Colors.white70,
                        ),
                      ),
                      const SizedBox(width: 4),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: statusColor.withOpacity(0.2),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Text(statusText, style: TextStyle(color: statusColor, fontSize: 10, fontWeight: FontWeight.bold)),
                      ),
                    ],
                  ),
                ],
              ),
            ),

            // Body Content
            Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFAF7F2),
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: Icon(icon, color: AppColors.primaryBrown, size: 28),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: AppColors.textDark)),
                            const SizedBox(height: 4),
                            Text(subtitle, style: const TextStyle(color: AppColors.textMuted, fontSize: 11)),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),

                  // Progress Row
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Terkumpul', style: TextStyle(color: AppColors.textMuted, fontSize: 11)),
                          const SizedBox(height: 2),
                          Text(collected, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15, color: AppColors.textDark)),
                        ],
                      ),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          const Text('Target', style: TextStyle(color: AppColors.textMuted, fontSize: 11)),
                          const SizedBox(height: 2),
                          Text(target, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15, color: AppColors.textDark)),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),

                  // Progress Bar
                  Stack(
                    children: [
                      Container(height: 8, decoration: BoxDecoration(color: const Color(0xFFEBE6DF), borderRadius: BorderRadius.circular(4))),
                      FractionallySizedBox(
                        widthFactor: (percent / 100).clamp(0.0, 1.0),
                        child: Container(
                          height: 8,
                          decoration: BoxDecoration(
                            color: progressColor,
                            borderRadius: BorderRadius.circular(4),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),

                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(shortage, style: const TextStyle(color: Color(0xFFC25E38), fontSize: 11, fontWeight: FontWeight.bold)),
                      Text('$percent%', style: const TextStyle(color: AppColors.textDark, fontSize: 11, fontWeight: FontWeight.bold)),
                    ],
                  ),
                  if (onEditDeadline != null) ...[
                    const SizedBox(height: 14),
                    SizedBox(
                      width: double.infinity,
                      height: 40,
                      child: OutlinedButton.icon(
                        onPressed: onEditDeadline,
                        icon: const Icon(Icons.edit_calendar_outlined, size: 16),
                        label: Text(
                          deadlineButtonLabel ?? 'Atur Tenggat Waktu',
                          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                        ),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: AppColors.primaryBrown,
                          side: const BorderSide(color: Color(0xFFE3D6C8)),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(20),
                          ),
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
