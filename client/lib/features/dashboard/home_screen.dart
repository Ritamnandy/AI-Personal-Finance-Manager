import 'package:fl_chart/fl_chart.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/theme/app_colors.dart';
import '../../core/utils/currency_formatter.dart';
import '../../data/models/transaction_model.dart';
import '../../providers/auth_provider.dart';
import '../../providers/finance_provider.dart';
import '../../shared/animations/animated_balance_text.dart';
import '../../shared/widgets/skeuo_card.dart';
import '../../shared/widgets/state_views.dart';
import '../transactions/widgets/transaction_form_sheet.dart';
import '../transactions/widgets/transaction_tile.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final finance = context.read<FinanceProvider>();
      if (finance.summary == null && !finance.isLoading) {
        finance.loadDashboard();
      }
    });
  }

  String _greeting() {
    final hour = DateTime.now().hour;
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final finance = context.watch<FinanceProvider>();
    final user = auth.user;
    final brightness = Theme.of(context).brightness;

    return Scaffold(
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: finance.loadDashboard,
          child: CustomScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            slivers: [
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(20, 14, 20, 100),
                sliver: SliverList(
                  delegate: SliverChildListDelegate([
                    _Header(
                      greeting: _greeting(),
                      userName: user?.name ?? 'User',
                      initials: user?.initials ?? 'U',
                      onProfileTap: () => context.go('/profile'),
                      onNotificationTap: () => context.push('/home/insights'),
                    ),
                    const SizedBox(height: 18),
                    if (finance.isLoading && finance.summary == null) ...[
                      const SkeletonBox(height: 176),
                      const SizedBox(height: 16),
                      const SkeletonBox(height: 92),
                      const SizedBox(height: 16),
                      const SkeletonBox(height: 160),
                    ] else if (finance.error != null &&
                        finance.summary == null) ...[
                      StateMessageView(
                        icon: Icons.cloud_off_rounded,
                        title: 'Unable to load dashboard',
                        message: finance.error!,
                        actionLabel: 'Retry',
                        onAction: finance.loadDashboard,
                        isError: true,
                      ),
                    ] else ...[
                      _TotalBalanceCard(
                            balance: finance.totalBalance,
                            growthPercent: finance.monthlyGrowthPercent,
                            obscured: finance.hideBalances,
                            onToggleVisibility: finance.toggleBalanceVisibility,
                          )
                          .animate()
                          .fadeIn(duration: 320.ms)
                          .slideY(begin: 0.06, end: 0),
                      const SizedBox(height: 18),
                      _QuickActionsRow(
                        onIncome: () => showTransactionFormSheet(
                          context,
                          initialType: TransactionType.income,
                        ),
                        onExpense: () => showTransactionFormSheet(
                          context,
                          initialType: TransactionType.expense,
                        ),
                        onTransfer: () => showTransactionFormSheet(
                          context,
                          initialType: TransactionType.transfer,
                        ),
                        onMore: () => context.push('/home/categories'),
                      ),
                      const SizedBox(height: 18),
                      _FinancialOverviewRow(
                        income: finance.totalIncome,
                        expense: finance.totalExpense,
                        savings: finance.totalSavings,
                        obscured: finance.hideBalances,
                      ),
                      const SizedBox(height: 18),
                      _AiInsightCard(
                        insight: finance.aiInsight,
                        onViewDetails: () => context.go('/ai-assistant'),
                      ),
                      const SizedBox(height: 18),
                      _WeeklySpendingCard(
                        weeklySpending: finance.weeklySpending,
                        brightness: brightness,
                        onInsightsTap: () => context.push('/home/insights'),
                      ),
                      const SizedBox(height: 20),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            'Recent Transactions',
                            style: Theme.of(context).textTheme.titleLarge,
                          ),
                          TextButton(
                            onPressed: () => context.go('/transactions'),
                            child: const Text('See all'),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      if (finance.recentTransactions.isEmpty)
                        SkeuoCard(
                          child: Row(
                            children: [
                              const Icon(
                                Icons.receipt_long_rounded,
                                color: AppColors.primary,
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Text(
                                  'No transactions yet. Tap + Add Expense or ask FinPilot AI to log one.',
                                  style: Theme.of(context).textTheme.bodyMedium,
                                ),
                              ),
                            ],
                          ),
                        )
                      else
                        ...finance.recentTransactions.map(
                          (tx) => TransactionTile(transaction: tx),
                        ),
                    ],
                  ]),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({
    required this.greeting,
    required this.userName,
    required this.initials,
    required this.onProfileTap,
    required this.onNotificationTap,
  });

  final String greeting;
  final String userName;
  final String initials;
  final VoidCallback onProfileTap;
  final VoidCallback onNotificationTap;

  @override
  Widget build(BuildContext context) {
    final today = DateFormat('EEE, MMM d').format(DateTime.now());
    return Row(
      children: [
        GestureDetector(
          onTap: onProfileTap,
          child: CircleAvatar(
            radius: 22,
            backgroundColor: AppColors.primary.withValues(alpha: 0.14),
            child: Text(
              initials,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                color: AppColors.primary,
                fontWeight: FontWeight.w800,
              ),
            ),
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '$greeting, $userName',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: Theme.of(context).textTheme.titleLarge,
              ),
              Text(today, style: Theme.of(context).textTheme.bodyMedium),
            ],
          ),
        ),
        SkeuoCard(
          padding: const EdgeInsets.all(10),
          borderRadius: BorderRadius.circular(14),
          onTap: onNotificationTap,
          child: const Icon(Icons.insights_rounded, size: 22),
        ),
      ],
    );
  }
}

class _TotalBalanceCard extends StatelessWidget {
  const _TotalBalanceCard({
    required this.balance,
    required this.growthPercent,
    required this.obscured,
    required this.onToggleVisibility,
  });

  final double balance;
  final double growthPercent;
  final bool obscured;
  final VoidCallback onToggleVisibility;

  @override
  Widget build(BuildContext context) {
    final positive = growthPercent >= 0;
    return SkeuoCard(
      gradient: AppColors.balanceCardGradient,
      padding: const EdgeInsets.all(22),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Total Balance',
                style: Theme.of(context).textTheme.bodyMedium
                    ?.copyWith(color: Colors.white.withValues(alpha: 0.85)),
              ),
              IconButton(
                onPressed: onToggleVisibility,
                padding: EdgeInsets.zero,
                constraints: const BoxConstraints(),
                icon: Icon(
                  obscured
                      ? Icons.visibility_off_rounded
                      : Icons.visibility_rounded,
                  color: Colors.white,
                  size: 20,
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          AnimatedBalanceText(
            value: balance,
            obscured: obscured,
            style: Theme.of(context).textTheme.displayLarge
                ?.copyWith(color: Colors.white, fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.18),
              borderRadius: BorderRadius.circular(999),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  positive
                      ? Icons.trending_up_rounded
                      : Icons.trending_down_rounded,
                  size: 16,
                  color: Colors.white,
                ),
                const SizedBox(width: 6),
                Text(
                  '${positive ? '+' : ''}${growthPercent.toStringAsFixed(1)}% this month',
                  style: Theme.of(context).textTheme.labelSmall
                      ?.copyWith(color: Colors.white),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _QuickActionsRow extends StatelessWidget {
  const _QuickActionsRow({
    required this.onIncome,
    required this.onExpense,
    required this.onTransfer,
    required this.onMore,
  });

  final VoidCallback onIncome;
  final VoidCallback onExpense;
  final VoidCallback onTransfer;
  final VoidCallback onMore;

  @override
  Widget build(BuildContext context) {
    final brightness = Theme.of(context).brightness;
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        _QuickActionButton(
          icon: Icons.add_rounded,
          label: 'Income',
          color: AppColors.income(brightness),
          onTap: onIncome,
        ),
        _QuickActionButton(
          icon: Icons.remove_rounded,
          label: 'Expense',
          color: AppColors.expense(brightness),
          onTap: onExpense,
        ),
        _QuickActionButton(
          icon: Icons.swap_horiz_rounded,
          label: 'Transfer',
          color: AppColors.info,
          onTap: onTransfer,
        ),
        _QuickActionButton(
          icon: Icons.grid_view_rounded,
          label: 'Categories',
          color: AppColors.primary,
          onTap: onMore,
        ),
      ],
    );
  }
}

class _QuickActionButton extends StatelessWidget {
  const _QuickActionButton({
    required this.icon,
    required this.label,
    required this.color,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Expanded(
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: 4),
      child: SkeuoCard(
        padding: const EdgeInsets.symmetric(vertical: 12),
        borderRadius: BorderRadius.circular(18),
        onTap: onTap,
        child: Column(
          children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.14),
                shape: BoxShape.circle,
              ),
              child: Icon(icon, color: color, size: 20),
            ),
            const SizedBox(height: 6),
            Text(
              label,
              style: Theme.of(context).textTheme.labelSmall,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ],
        ),
      ),
    ),
  );
}

class _FinancialOverviewRow extends StatelessWidget {
  const _FinancialOverviewRow({
    required this.income,
    required this.expense,
    required this.savings,
    required this.obscured,
  });

  final double income;
  final double expense;
  final double savings;
  final bool obscured;

  @override
  Widget build(BuildContext context) {
    final brightness = Theme.of(context).brightness;
    return Row(
      children: [
        Expanded(
          child: _MetricCard(
            label: 'Income',
            value: obscured ? '••••' : money(income, compact: true),
            color: AppColors.income(brightness),
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: _MetricCard(
            label: 'Expenses',
            value: obscured ? '••••' : money(expense, compact: true),
            color: AppColors.expense(brightness),
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: _MetricCard(
            label: 'Savings',
            value: obscured ? '••••' : money(savings, compact: true),
            color: AppColors.primary,
          ),
        ),
      ],
    );
  }
}

class _MetricCard extends StatelessWidget {
  const _MetricCard({
    required this.label,
    required this.value,
    required this.color,
  });

  final String label;
  final String value;
  final Color color;

  @override
  Widget build(BuildContext context) => SkeuoCard(
    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: Theme.of(context).textTheme.labelSmall),
        const SizedBox(height: 6),
        Text(
          value,
          style: Theme.of(context).textTheme.titleMedium
              ?.copyWith(color: color, fontWeight: FontWeight.w800),
        ),
      ],
    ),
  );
}

class _AiInsightCard extends StatelessWidget {
  const _AiInsightCard({required this.insight, required this.onViewDetails});

  final String insight;
  final VoidCallback onViewDetails;

  @override
  Widget build(BuildContext context) => SkeuoCard(
    gradient: AppColors.aiGradient,
    padding: const EdgeInsets.all(16),
    onTap: onViewDetails,
    child: Row(
      children: [
        Container(
          width: 42,
          height: 42,
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.2),
            borderRadius: BorderRadius.circular(14),
          ),
          child: const Icon(Icons.auto_awesome_rounded, color: Colors.white),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'FinPilot AI Insight',
                style: Theme.of(context).textTheme.labelSmall
                    ?.copyWith(color: Colors.white.withValues(alpha: 0.85)),
              ),
              const SizedBox(height: 3),
              Text(
                insight,
                style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                  color: Colors.white,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(width: 8),
        const Icon(
          Icons.arrow_forward_ios_rounded,
          color: Colors.white,
          size: 16,
        ),
      ],
    ),
  );
}

class _WeeklySpendingCard extends StatelessWidget {
  const _WeeklySpendingCard({
    required this.weeklySpending,
    required this.brightness,
    required this.onInsightsTap,
  });

  final List<double> weeklySpending;
  final Brightness brightness;
  final VoidCallback onInsightsTap;

  @override
  Widget build(BuildContext context) {
    final values = weeklySpending.isEmpty
        ? const [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
        : weeklySpending.take(7).toList();
    final maxY = values.fold<double>(100, (m, v) => v > m ? v : m) * 1.2;
    const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

    return SkeuoCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  'Weekly Spending',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
              ),
              TextButton(
                onPressed: onInsightsTap,
                child: const Text('Analytics'),
              ),
            ],
          ),
          const SizedBox(height: 12),
          SizedBox(
            height: 140,
            child: BarChart(
              BarChartData(
                maxY: maxY,
                gridData: const FlGridData(show: false),
                borderData: FlBorderData(show: false),
                titlesData: FlTitlesData(
                  topTitles: const AxisTitles(
                    sideTitles: SideTitles(showTitles: false),
                  ),
                  rightTitles: const AxisTitles(
                    sideTitles: SideTitles(showTitles: false),
                  ),
                  leftTitles: const AxisTitles(
                    sideTitles: SideTitles(showTitles: false),
                  ),
                  bottomTitles: AxisTitles(
                    sideTitles: SideTitles(
                      showTitles: true,
                      getTitlesWidget: (val, _) {
                        final idx = val.toInt();
                        if (idx < 0 || idx >= days.length) {
                          return const SizedBox.shrink();
                        }
                        return Text(
                          days[idx],
                          style: Theme.of(context).textTheme.labelSmall,
                        );
                      },
                    ),
                  ),
                ),
                barGroups: List.generate(
                  values.length,
                  (i) => BarChartGroupData(
                    x: i,
                    barRods: [
                      BarChartRodData(
                        toY: values[i],
                        width: 14,
                        borderRadius: BorderRadius.circular(6),
                        gradient: AppColors.aiGradient,
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
