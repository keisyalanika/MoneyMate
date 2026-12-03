class BudgetModel {
  final String id;
  final String categoryId;
  final String categoryName;
  final double limitAmount;
  final double spentAmount;
  final double percentage;
  final String categoryIcon;
  final int month;
  final int year;
  final String periodType;
  final String startDate;
  final String endDate;

  BudgetModel({
    required this.id,
    required this.categoryId,
    required this.categoryName,
    required this.limitAmount,
    required this.spentAmount,
    required this.percentage,
    this.categoryIcon = '',
    this.month = 0,
    this.year = 0,
    this.periodType = 'monthly',
    this.startDate = '',
    this.endDate = '',
  });

  factory BudgetModel.fromJson(Map<String, dynamic> json) {
    return BudgetModel(
      id: json['id']?.toString() ?? '',
      categoryId: (json['category_id'] ?? json['categoryId'])?.toString() ?? '',
      categoryName: json['category_name'] ?? json['categoryName'] ?? 'Kategori',
      limitAmount: ((json['amount'] ?? json['limitAmount'] ?? 0) as num).toDouble(),
      spentAmount: ((json['spent_amount'] ?? json['spentAmount'] ?? 0) as num).toDouble(),
      percentage: ((json['percentage'] ?? 0) as num).toDouble(),
      categoryIcon: (json['category_icon'] ?? json['categoryIcon'])?.toString() ?? '',
      month: (json['month'] as num?)?.toInt() ?? 0,
      year: (json['year'] as num?)?.toInt() ?? 0,
      periodType: (json['period_type'] ?? json['periodType'] ?? 'monthly').toString(),
      startDate: (json['start_date'] ?? json['startDate'] ?? '').toString(),
      endDate: (json['end_date'] ?? json['endDate'] ?? '').toString(),
    );
  }

  String get periodLabel {
    String formatDate(String value) {
      if (value.isEmpty) return '';
      final parsed = DateTime.tryParse(value);
      if (parsed == null) return value;
      const months = [
        'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
        'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
      ];
      return '${parsed.day} ${months[parsed.month - 1]}';
    }

    if (periodType == 'weekly') {
      final start = formatDate(startDate);
      final end = formatDate(endDate);
      return start.isNotEmpty && end.isNotEmpty ? 'Mingguan $start–$end' : 'Mingguan';
    }
    if (periodType == 'custom') {
      final start = formatDate(startDate);
      final end = formatDate(endDate);
      return start.isNotEmpty && end.isNotEmpty ? '$start–$end' : 'Custom';
    }
    return 'Bulanan';
  }
}
