enum BudgetStatus {
  onTrack,
  warning,
  exceeded;

  static BudgetStatus fromString(String? value, double spent, double limit) {
    switch (value?.toUpperCase()) {
      case 'EXCEEDED':
        return BudgetStatus.exceeded;
      case 'WARNING':
        return BudgetStatus.warning;
      case 'ON_TRACK':
        return BudgetStatus.onTrack;
      default:
        if (limit <= 0) return BudgetStatus.onTrack;
        final ratio = spent / limit;
        if (ratio >= 1.0) return BudgetStatus.exceeded;
        if (ratio >= 0.8) return BudgetStatus.warning;
        return BudgetStatus.onTrack;
    }
  }
}

class BudgetModel {
  const BudgetModel({
    required this.id,
    required this.categoryId,
    required this.categoryName,
    required this.limitAmount,
    required this.spentAmount,
    required this.remainingAmount,
    required this.month,
    required this.year,
    required this.status,
  });

  final String id;
  final String categoryId;
  final String categoryName;
  final double limitAmount;
  final double spentAmount;
  final double remainingAmount;
  final int month;
  final int year;
  final BudgetStatus status;

  double get progress =>
      limitAmount <= 0 ? 0 : (spentAmount / limitAmount).clamp(0.0, 1.0);

  int get percentageUsed =>
      limitAmount <= 0 ? 0 : ((spentAmount / limitAmount) * 100).round();

  factory BudgetModel.fromJson(Map<String, dynamic> json) {
    final categoryObj = json['category'];
    final categoryName = categoryObj is Map<String, dynamic>
        ? (categoryObj['name'] ?? 'General').toString()
        : (json['categoryName'] ?? json['category'] ?? 'General').toString();
    final categoryId = categoryObj is Map<String, dynamic>
        ? (categoryObj['id'] ?? '').toString()
        : (json['categoryId'] ?? categoryName).toString();

    final limit = _toDouble(
      json['limitAmount'] ?? json['limit'] ?? json['amount'],
    );
    final spent = _toDouble(json['spentAmount'] ?? json['spent']);
    final remaining =
        json.containsKey('remainingAmount') || json.containsKey('remaining')
        ? _toDouble(json['remainingAmount'] ?? json['remaining'])
        : (limit - spent);

    return BudgetModel(
      id: (json['id'] ?? '').toString(),
      categoryId: categoryId,
      categoryName: categoryName,
      limitAmount: limit,
      spentAmount: spent,
      remainingAmount: remaining,
      month: (json['month'] as num?)?.toInt() ?? DateTime.now().month,
      year: (json['year'] as num?)?.toInt() ?? DateTime.now().year,
      status: BudgetStatus.fromString(json['status']?.toString(), spent, limit),
    );
  }

  Map<String, dynamic> toPayload() => {
    'categoryId': categoryId,
    'category': categoryName,
    'limitAmount': limitAmount,
    'month': month,
    'year': year,
  };
}

class BudgetOverviewModel {
  const BudgetOverviewModel({
    required this.totalBudget,
    required this.totalSpent,
    required this.totalRemaining,
    required this.budgets,
  });

  final double totalBudget;
  final double totalSpent;
  final double totalRemaining;
  final List<BudgetModel> budgets;

  factory BudgetOverviewModel.fromJson(dynamic raw) {
    if (raw is List) {
      final list = raw
          .whereType<Map<String, dynamic>>()
          .map(BudgetModel.fromJson)
          .toList();
      final totalBudget = list.fold<double>(0, (s, b) => s + b.limitAmount);
      final totalSpent = list.fold<double>(0, (s, b) => s + b.spentAmount);
      return BudgetOverviewModel(
        totalBudget: totalBudget,
        totalSpent: totalSpent,
        totalRemaining: totalBudget - totalSpent,
        budgets: list,
      );
    }
    final map = raw as Map<String, dynamic>;
    final rawList =
        (map['budgets'] ?? map['items'] ?? const []) as List<dynamic>;
    final list = rawList
        .whereType<Map<String, dynamic>>()
        .map(BudgetModel.fromJson)
        .toList();
    final totalBudget = map.containsKey('totalBudget')
        ? _toDouble(map['totalBudget'])
        : list.fold<double>(0, (s, b) => s + b.limitAmount);
    final totalSpent = map.containsKey('totalSpent')
        ? _toDouble(map['totalSpent'])
        : list.fold<double>(0, (s, b) => s + b.spentAmount);
    final totalRemaining = map.containsKey('totalRemaining')
        ? _toDouble(map['totalRemaining'])
        : (totalBudget - totalSpent);

    return BudgetOverviewModel(
      totalBudget: totalBudget,
      totalSpent: totalSpent,
      totalRemaining: totalRemaining,
      budgets: list,
    );
  }
}

double _toDouble(dynamic value) {
  if (value is num) return value.toDouble();
  if (value is String) return double.tryParse(value) ?? 0.0;
  return 0.0;
}
