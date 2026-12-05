import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/theme/app_colors.dart';
import '../../core/utils/currency_formatter.dart';
import '../../data/models/budget_model.dart';
import '../../providers/budget_provider.dart';
import '../../shared/widgets/skeuo_card.dart';
import '../../shared/widgets/state_views.dart';
import 'widgets/budget_form_sheet.dart';

class BudgetScreen extends StatefulWidget {
  const BudgetScreen({super.key});

  @override
  State<BudgetScreen> createState() => _BudgetScreenState();
}

class _BudgetScreenState extends State<BudgetScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final provider = context.read<BudgetProvider>();
      if (provider.overview == null && !provider.isLoading) {
        provider.loadBudgets();
      }
    });
  }

  Future<void> _confirmDelete(BudgetProvider provider, BudgetModel b) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Budget'),
        content: Text('Delete monthly budget for ${b.categoryName}?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            child: Text(
              'Delete',
              style: TextStyle(
                color: AppColors.expense(Theme.of(ctx).brightness),
              ),
            ),
          ),
        ],
      ),
    );
    if (confirmed == true) {
      await provider.deleteBudget(b.id);
    }
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<BudgetProvider>();
    final brightness = Theme.of(context).brightness;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Budgets'),
        actions: [
          IconButton(
            tooltip: 'Create budget',
            onPressed: () => showBudgetFormSheet(context),
            icon: const Icon(
              Icons.add_circle_rounded,
              color: AppColors.primary,
            ),
          ),
        ],
      ),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: () => provider.loadBudgets(),
          child: provider.isLoading && provider.overview == null
              ? ListView(
                  padding: const EdgeInsets.all(20),
                  children: const [
                    SkeletonBox(height: 150),
                    SizedBox(height: 16),
                    SkeletonBox(height: 98),
                    SizedBox(height: 12),
                    SkeletonBox(height: 98),
                  ],
                )
              : provider.error != null && provider.overview == null
              ? ListView(
                  children: [
                    StateMessageView(
                      icon: Icons.cloud_off_rounded,
                      title: 'Unable to load budgets',
                      message: provider.error!,
                      actionLabel: 'Retry',
                      onAction: provider.loadBudgets,
                      isError: true,
                    ),
                  ],
                )
              : ListView(
                  padding: const EdgeInsets.fromLTRB(20, 8, 20, 100),
                  children: [
                    _BudgetSummaryCard(
                      totalBudget: provider.totalBudget,
                      totalSpent: provider.totalSpent,
                      totalRemaining: provider.totalRemaining,
                      month: provider.selectedMonth,
                      year: provider.selectedYear,
                    ),
                    const SizedBox(height: 20),
                    Text(
                      'Category Budgets',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    const SizedBox(height: 12),
                    if (provider.budgets.isEmpty)
                      StateMessageView(
                        icon: Icons.pie_chart_outline_rounded,
                        title: 'No category budgets',
                        message: 'Create a monthly budget to track category spending.',
                        actionLabel: 'Create Budget',
                        onAction: () => showBudgetFormSheet(context),
                      )
                    else
                      ...provider.budgets.map(
                        (b) => _BudgetCategoryCard(
                          budget: b,
                          brightness: brightness,
                          onTap: () =>
                              context.push('/budget/${b.id}', extra: b),
                          onEdit: () =>
                              showBudgetFormSheet(context, existing: b),
                          onDelete: () => _confirmDelete(provider, b),
                        ),
                      ),
                  ],
                ),
        ),
      ),
    );
  }
}

class _BudgetSummaryCard extends StatelessWidget {
  const _BudgetSummaryCard({
    required this.totalBudget,
    required this.totalSpent,
    required this.totalRemaining,
    required this.month,
    required this.year,
  });

  final double totalBudget;
  final double totalSpent;
  final double totalRemaining;
  final int month;
  final int year;

  @override
  Widget build(BuildContext context) {
    final progress = totalBudget <= 0
        ? 0.0
        : (totalSpent / totalBudget).clamp(0.0, 1.0);

    return SkeuoCard(
      gradient: AppColors.balanceCardGradient,
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            '${monthName(month)} $year Overview',
            style: Theme.of(context).textTheme.bodyMedium
                ?.copyWith(color: Colors.white.withValues(alpha: 0.85)),
          ),
          const SizedBox(height: 8),
          Text(
            money(totalRemaining),
            style: Theme.of(context).textTheme.displayMedium
                ?.copyWith(color: Colors.white, fontWeight: FontWeight.w800),
          ),
          Text(
            'remaining of ${money(totalBudget)}',
            style: Theme.of(context).textTheme.bodyMedium
                ?.copyWith(color: Colors.white.withValues(alpha: 0.85)),
          ),
          const SizedBox(height: 16),
          ClipRRect(
            borderRadius: BorderRadius.circular(999),
            child: TweenAnimationBuilder<double>(
              tween: Tween<double>(begin: 0, end: progress),
              duration: const Duration(milliseconds: 600),
              builder: (_, value, _) => LinearProgressIndicator(
                value: value,
                minHeight: 8,
                backgroundColor: Colors.white.withValues(alpha: 0.24),
                valueColor: const AlwaysStoppedAnimation<Color>(Colors.white),
              ),
            ),
          ),
          const SizedBox(height: 10),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Spent: ${money(totalSpent)}',
                style: Theme.of(context).textTheme.labelSmall
                    ?.copyWith(color: Colors.white),
              ),
              Text(
                '${(progress * 100).round()}% used',
                style: Theme.of(context).textTheme.labelSmall
                    ?.copyWith(color: Colors.white),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _BudgetCategoryCard extends StatelessWidget {
  const _BudgetCategoryCard({
    required this.budget,
    required this.brightness,
    required this.onTap,
    required this.onEdit,
    required this.onDelete,
  });

  final BudgetModel budget;
  final Brightness brightness;
  final VoidCallback onTap;
  final VoidCallback onEdit;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final (statusLabel, color) = switch (budget.status) {
      BudgetStatus.exceeded => ('Exceeded', AppColors.expense(brightness)),
      BudgetStatus.warning => ('Near Limit', AppColors.warning(brightness)),
      BudgetStatus.onTrack => ('On Track', AppColors.income(brightness)),
    };

    return SkeuoCard(
      margin: const EdgeInsets.only(bottom: 12),
      onTap: onTap,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  budget.categoryName,
                  style: Theme.of(context).textTheme.titleMedium,
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 4,
                ),
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.14),
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Text(
                  statusLabel,
                  style: Theme.of(context).textTheme.labelSmall
                      ?.copyWith(color: color, fontWeight: FontWeight.w700),
                ),
              ),
              PopupMenuButton<String>(
                onSelected: (v) {
                  if (v == 'edit') onEdit();
                  if (v == 'delete') onDelete();
                },
                itemBuilder: (_) => const [
                  PopupMenuItem(value: 'edit', child: Text('Edit')),
                  PopupMenuItem(value: 'delete', child: Text('Delete')),
                ],
              ),
            ],
          ),
          const SizedBox(height: 8),
          ClipRRect(
            borderRadius: BorderRadius.circular(999),
            child: TweenAnimationBuilder<double>(
              tween: Tween<double>(begin: 0, end: budget.progress),
              duration: const Duration(milliseconds: 550),
              builder: (_, value, _) => LinearProgressIndicator(
                value: value,
                minHeight: 8,
                backgroundColor: color.withValues(alpha: 0.16),
                valueColor: AlwaysStoppedAnimation<Color>(color),
              ),
            ),
          ),
          const SizedBox(height: 10),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  '${money(budget.spentAmount)} / ${money(budget.limitAmount)}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
              ),
              const SizedBox(width: 8),
              Text(
                '${money(budget.remainingAmount)} left',
                style: Theme.of(context).textTheme.labelLarge
                    ?.copyWith(color: color),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
