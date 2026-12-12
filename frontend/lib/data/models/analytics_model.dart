import 'transaction_model.dart';

class DashboardSummaryModel {
  const DashboardSummaryModel({
    required this.totalBalance,
    required this.totalIncome,
    required this.totalExpense,
    required this.totalSavings,
    required this.monthlyGrowthPercent,
    required this.aiInsight,
    required this.weeklySpending,
    required this.recentTransactions,
  });

  final double totalBalance;
  final double totalIncome;
  final double totalExpense;
  final double totalSavings;
  final double monthlyGrowthPercent;
  final String aiInsight;
  final List<double> weeklySpending;
  final List<TransactionModel> recentTransactions;

  factory DashboardSummaryModel.fromJson(Map<String, dynamic> json) {
    final rawWeekly = json['weeklySpending'] as List<dynamic>? ?? const [];
    final rawRecent = json['recentTransactions'] as List<dynamic>? ?? const [];
    final balances = json['accountBalanceByCurrency'] is Map<String, dynamic>
        ? json['accountBalanceByCurrency'] as Map<String, dynamic>
        : const <String, dynamic>{};
    final baseCurrency = json['baseCurrency']?.toString();

    return DashboardSummaryModel(
      totalBalance: _d(
        json['totalBalance'] ??
            json['balance'] ??
            (baseCurrency == null ? null : balances[baseCurrency]),
      ),
      totalIncome: _d(json['totalIncome'] ?? json['income']),
      totalExpense: _d(json['totalExpense'] ?? json['expense']),
      totalSavings: _d(json['totalSavings'] ?? json['savings']),
      monthlyGrowthPercent: _d(
        json['monthlyGrowthPercent'] ?? json['growthPercent'],
      ),
      aiInsight:
          (json['aiInsight'] ??
                  'Ask FinPilot AI to analyze your latest spending patterns.')
              .toString(),
      weeklySpending: rawWeekly.map(_d).toList(),
      recentTransactions: rawRecent
          .whereType<Map<String, dynamic>>()
          .map(TransactionModel.fromJson)
          .toList(),
    );
  }
}

class MonthlyAnalyticsPoint {
  const MonthlyAnalyticsPoint({
    required this.label,
    required this.income,
    required this.expense,
    required this.savings,
  });

  final String label;
  final double income;
  final double expense;
  final double savings;

  factory MonthlyAnalyticsPoint.fromJson(Map<String, dynamic> json) {
    final totals = json['currencyTotals'] is Map<String, dynamic>
        ? json['currencyTotals'] as Map<String, dynamic>
        : const <String, dynamic>{};
    final firstCurrency =
        totals.values.whereType<Map<String, dynamic>>().firstOrNull ??
        const <String, dynamic>{};
    return MonthlyAnalyticsPoint(
      label: (json['label'] ?? json['month'] ?? '').toString(),
      income: _d(json['income'] ?? firstCurrency['income']),
      expense: _d(json['expense'] ?? firstCurrency['expense']),
      savings: _d(json['savings'] ?? firstCurrency['savings']),
    );
  }
}

class CategoryBreakdownItem {
  const CategoryBreakdownItem({
    required this.category,
    required this.amount,
    required this.percentage,
    this.colorHex = '#6352E8',
  });

  final String category;
  final double amount;
  final double percentage;
  final String colorHex;

  factory CategoryBreakdownItem.fromJson(Map<String, dynamic> json) =>
      CategoryBreakdownItem(
        category: (json['category'] ?? json['name'] ?? 'Other').toString(),
        amount: _d(json['amount'] ?? json['total']),
        percentage: _d(json['percentage']),
        colorHex: (json['color'] ?? '#6352E8').toString(),
      );
}

class FinancialReportModel {
  const FinancialReportModel({
    required this.id,
    required this.title,
    required this.periodLabel,
    required this.totalIncome,
    required this.totalExpense,
    required this.totalSavings,
    required this.savingsRatePercent,
    required this.highlights,
    required this.generatedAt,
  });

  final String id;
  final String title;
  final String periodLabel;
  final double totalIncome;
  final double totalExpense;
  final double totalSavings;
  final double savingsRatePercent;
  final List<String> highlights;
  final DateTime generatedAt;

  factory FinancialReportModel.fromJson(Map<String, dynamic> json) {
    final report = json['report'] is Map<String, dynamic>
        ? json['report'] as Map<String, dynamic>
        : json;
    return FinancialReportModel(
      id: (json['id'] ?? '').toString(),
      title: (json['title'] ?? 'Monthly Financial Report').toString(),
      periodLabel: (json['periodLabel'] ?? report['period'] ?? 'Current Month')
          .toString(),
      totalIncome: _d(report['totalIncome'] ?? report['income']),
      totalExpense: _d(report['totalExpense'] ?? report['expense']),
      totalSavings: _d(report['totalSavings'] ?? report['savings']),
      savingsRatePercent: _d(
        report['savingsRatePercent'] ?? report['savingsRate'],
      ),
      highlights: (report['highlights'] as List<dynamic>? ?? const [])
          .map((e) => e.toString())
          .toList(),
      generatedAt:
          DateTime.tryParse(
            (json['generatedAt'] ?? json['createdAt'] ?? '').toString(),
          ) ??
          DateTime.now(),
    );
  }
}

double _d(dynamic value) {
  if (value is num) return value.toDouble();
  if (value is String) return double.tryParse(value) ?? 0.0;
  return 0.0;
}
