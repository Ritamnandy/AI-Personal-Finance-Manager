import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/utils/currency_formatter.dart';
import '../../../data/models/ai_chat_models.dart';
import '../../../shared/widgets/skeuo_card.dart';

/// Dispatcher that renders the appropriate structured rich financial card
/// for an [AiMessageModel] from the backend.
class AiRichResponseCard extends StatelessWidget {
  const AiRichResponseCard({super.key, required this.message});

  final AiMessageModel message;

  @override
  Widget build(BuildContext context) {
    return switch (message.responseType) {
      AiResponseType.transactionConfirmation => TransactionConfirmationCard(
        message: message,
      ),
      AiResponseType.expenseSummary => ExpenseSummaryCard(message: message),
      AiResponseType.budgetProgress => BudgetProgressCard(message: message),
      AiResponseType.categoryBreakdown => CategoryBreakdownCard(
        message: message,
      ),
      AiResponseType.monthlyReport => MonthlyReportCard(message: message),
      AiResponseType.recommendation => RecommendationCard(message: message),
      AiResponseType.text => const SizedBox.shrink(),
    };
  }
}

class TransactionConfirmationCard extends StatelessWidget {
  const TransactionConfirmationCard({super.key, required this.message});

  final AiMessageModel message;

  @override
  Widget build(BuildContext context) {
    final meta = message.metadata;
    final brightness = Theme.of(context).brightness;
    final type = (meta['type'] ?? 'EXPENSE').toString().toUpperCase();
    final isIncome = type == 'INCOME';
    final amount = _num(meta['amount']);
    final category = (meta['category'] ?? 'General').toString();
    final description = (meta['description'] ?? '').toString();
    final color = isIncome
        ? AppColors.income(brightness)
        : AppColors.expense(brightness);

    return SkeuoCard(
      padding: const EdgeInsets.all(14),
      borderColor: color.withValues(alpha: 0.35),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.14),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(Icons.check_circle_rounded, color: color),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  isIncome ? 'Income Recorded' : 'Expense Recorded',
                  style: Theme.of(context).textTheme.labelSmall
                      ?.copyWith(color: color, fontWeight: FontWeight.w700),
                ),
                Text(
                  description.isNotEmpty ? description : category,
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                Text(category, style: Theme.of(context).textTheme.bodyMedium),
              ],
            ),
          ),
          Text(
            '${isIncome ? '+' : '-'}${money(amount)}',
            style: Theme.of(context).textTheme.titleMedium
                ?.copyWith(color: color, fontWeight: FontWeight.w800),
          ),
        ],
      ),
    );
  }
}

class ExpenseSummaryCard extends StatelessWidget {
  const ExpenseSummaryCard({super.key, required this.message});

  final AiMessageModel message;

  @override
  Widget build(BuildContext context) {
    final meta = message.metadata;
    final total = _num(meta['totalExpense'] ?? meta['total']);
    final category = (meta['category'] ?? 'All Categories').toString();
    final period = (meta['period'] ?? 'This Month').toString();
    final brightness = Theme.of(context).brightness;

    return SkeuoCard(
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Expense Summary',
                style: Theme.of(context).textTheme.labelSmall
                    ?.copyWith(color: AppColors.primary),
              ),
              Text(period, style: Theme.of(context).textTheme.labelSmall),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            money(total),
            style: Theme.of(context).textTheme.headlineMedium?.copyWith(
              color: AppColors.expense(brightness),
              fontWeight: FontWeight.w800,
            ),
          ),
          Text(
            'Category: $category',
            style: Theme.of(context).textTheme.bodyMedium,
          ),
        ],
      ),
    );
  }
}

class BudgetProgressCard extends StatelessWidget {
  const BudgetProgressCard({super.key, required this.message});

  final AiMessageModel message;

  @override
  Widget build(BuildContext context) {
    final meta = message.metadata;
    final category = (meta['category'] ?? 'Monthly Budget').toString();
    final spent = _num(meta['spent']);
    final limit = _num(meta['limit']);
    final remaining = meta.containsKey('remaining')
        ? _num(meta['remaining'])
        : (limit - spent);
    final progress = limit <= 0 ? 0.0 : (spent / limit).clamp(0.0, 1.0);
    final brightness = Theme.of(context).brightness;
    final color = progress >= 1
        ? AppColors.expense(brightness)
        : (progress >= 0.8
              ? AppColors.warning(brightness)
              : AppColors.income(brightness));

    return SkeuoCard(
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(category, style: Theme.of(context).textTheme.titleMedium),
              Text(
                '${(progress * 100).round()}%',
                style: Theme.of(context).textTheme.labelLarge
                    ?.copyWith(color: color),
              ),
            ],
          ),
          const SizedBox(height: 8),
          ClipRRect(
            borderRadius: BorderRadius.circular(999),
            child: LinearProgressIndicator(
              value: progress,
              minHeight: 8,
              backgroundColor: color.withValues(alpha: 0.16),
              valueColor: AlwaysStoppedAnimation<Color>(color),
            ),
          ),
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Spent ${money(spent)} of ${money(limit)}',
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              Text(
                '${money(remaining)} left',
                style: Theme.of(context).textTheme.labelSmall
                    ?.copyWith(color: color),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class CategoryBreakdownCard extends StatelessWidget {
  const CategoryBreakdownCard({super.key, required this.message});

  final AiMessageModel message;

  @override
  Widget build(BuildContext context) {
    final rawItems =
        message.metadata['categories'] as List<dynamic>? ?? const [];
    return SkeuoCard(
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Category Breakdown',
            style: Theme.of(context).textTheme.titleMedium,
          ),
          const SizedBox(height: 10),
          if (rawItems.isEmpty)
            Text(
              'No category breakdown items returned.',
              style: Theme.of(context).textTheme.bodyMedium,
            )
          else
            ...rawItems.whereType<Map<String, dynamic>>().map((item) {
              final name = (item['category'] ?? item['name'] ?? '').toString();
              final amount = _num(item['amount']);
              final pct = _num(item['percentage']);
              return Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(name, style: Theme.of(context).textTheme.bodyLarge),
                    Text(
                      '${money(amount)} (${pct.toStringAsFixed(0)}%)',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                  ],
                ),
              );
            }),
        ],
      ),
    );
  }
}

class MonthlyReportCard extends StatelessWidget {
  const MonthlyReportCard({super.key, required this.message});

  final AiMessageModel message;

  @override
  Widget build(BuildContext context) {
    final meta = message.metadata;
    final income = _num(meta['totalIncome'] ?? meta['income']);
    final expense = _num(meta['totalExpense'] ?? meta['expense']);
    final savings = _num(meta['totalSavings'] ?? meta['savings']);
    final brightness = Theme.of(context).brightness;

    return SkeuoCard(
      gradient: AppColors.balanceCardGradient,
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            (meta['title'] ?? 'Monthly Financial Report').toString(),
            style: Theme.of(context).textTheme.titleMedium
                ?.copyWith(color: Colors.white),
          ),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              _ReportStat(
                label: 'Income',
                value: money(income, compact: true),
                color: AppColors.incomeDark,
              ),
              _ReportStat(
                label: 'Expense',
                value: money(expense, compact: true),
                color: brightness == Brightness.dark
                    ? AppColors.expenseDark
                    : const Color(0xFFFFB4C2),
              ),
              _ReportStat(
                label: 'Savings',
                value: money(savings, compact: true),
                color: Colors.white,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _ReportStat extends StatelessWidget {
  const _ReportStat({
    required this.label,
    required this.value,
    required this.color,
  });

  final String label;
  final String value;
  final Color color;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(
        label,
        style: Theme.of(context).textTheme.labelSmall
            ?.copyWith(color: Colors.white70),
      ),
      const SizedBox(height: 4),
      Text(
        value,
        style: Theme.of(context).textTheme.titleMedium
            ?.copyWith(color: color, fontWeight: FontWeight.w800),
      ),
    ],
  );
}

class RecommendationCard extends StatelessWidget {
  const RecommendationCard({super.key, required this.message});

  final AiMessageModel message;

  @override
  Widget build(BuildContext context) {
    final title = (message.metadata['title'] ?? 'Smart Recommendation')
        .toString();
    final tip = (message.metadata['recommendation'] ?? message.content)
        .toString();

    return SkeuoCard(
      padding: const EdgeInsets.all(14),
      borderColor: AppColors.primary.withValues(alpha: 0.35),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              gradient: AppColors.aiGradient,
              borderRadius: BorderRadius.circular(10),
            ),
            child: const Icon(
              Icons.lightbulb_outline_rounded,
              color: Colors.white,
              size: 18,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: Theme.of(context).textTheme.titleMedium),
                const SizedBox(height: 4),
                Text(tip, style: Theme.of(context).textTheme.bodyMedium),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

double _num(dynamic v) {
  if (v is num) return v.toDouble();
  if (v is String) return double.tryParse(v) ?? 0.0;
  return 0.0;
}
