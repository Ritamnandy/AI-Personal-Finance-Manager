import 'package:fl_chart/fl_chart.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/theme/app_colors.dart';
import '../../core/utils/currency_formatter.dart';
import '../../providers/analytics_provider.dart';
import '../../shared/widgets/skeuo_card.dart';
import '../../shared/widgets/state_views.dart';
import '../../shared/widgets/tactile_button.dart';

class InsightsScreen extends StatefulWidget {
  const InsightsScreen({super.key});

  @override
  State<InsightsScreen> createState() => _InsightsScreenState();
}

class _InsightsScreenState extends State<InsightsScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final provider = context.read<AnalyticsProvider>();
      if (provider.monthlyPoints.isEmpty && !provider.isLoading) {
        provider.loadAnalytics();
        provider.loadMonthlyReport();
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<AnalyticsProvider>();
    final brightness = Theme.of(context).brightness;

    return Scaffold(
      appBar: AppBar(title: const Text('Analytics & Reports')),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: () async {
            await provider.loadAnalytics();
            await provider.loadMonthlyReport();
          },
          child: provider.isLoading && provider.monthlyPoints.isEmpty
              ? ListView(
                  padding: const EdgeInsets.all(20),
                  children: const [
                    SkeletonBox(height: 220),
                    SizedBox(height: 16),
                    SkeletonBox(height: 180),
                  ],
                )
              : provider.error != null && provider.monthlyPoints.isEmpty
              ? ListView(
                  children: [
                    StateMessageView(
                      icon: Icons.analytics_outlined,
                      title: 'Unable to load analytics',
                      message: provider.error!,
                      actionLabel: 'Retry',
                      onAction: provider.loadAnalytics,
                      isError: true,
                    ),
                  ],
                )
              : ListView(
                  padding: const EdgeInsets.all(20),
                  children: [
                    SkeuoCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Monthly Income vs Expense',
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                          const SizedBox(height: 14),
                          SizedBox(
                            height: 200,
                            child: provider.monthlyPoints.isEmpty
                                ? Center(
                                    child: Text(
                                      'No monthly data available yet.',
                                      style: Theme.of(context)
                                          .textTheme
                                          .bodyMedium,
                                    ),
                                  )
                                : BarChart(
                                    BarChartData(
                                      gridData: const FlGridData(show: false),
                                      borderData: FlBorderData(show: false),
                                      titlesData: FlTitlesData(
                                        topTitles: const AxisTitles(
                                          sideTitles: SideTitles(
                                            showTitles: false,
                                          ),
                                        ),
                                        rightTitles: const AxisTitles(
                                          sideTitles: SideTitles(
                                            showTitles: false,
                                          ),
                                        ),
                                        leftTitles: const AxisTitles(
                                          sideTitles: SideTitles(
                                            showTitles: false,
                                          ),
                                        ),
                                        bottomTitles: AxisTitles(
                                          sideTitles: SideTitles(
                                            showTitles: true,
                                            getTitlesWidget: (v, _) {
                                              final i = v.toInt();
                                              if (i < 0 ||
                                                  i >=
                                                      provider
                                                          .monthlyPoints
                                                          .length) {
                                                return const SizedBox.shrink();
                                              }
                                              return Text(
                                                provider.monthlyPoints[i].label,
                                                style: Theme.of(context)
                                                    .textTheme
                                                    .labelSmall,
                                              );
                                            },
                                          ),
                                        ),
                                      ),
                                      barGroups: List.generate(
                                        provider.monthlyPoints.length,
                                        (i) {
                                          final p = provider.monthlyPoints[i];
                                          return BarChartGroupData(
                                            x: i,
                                            barRods: [
                                              BarChartRodData(
                                                toY: p.income,
                                                width: 10,
                                                color: AppColors.income(
                                                  brightness,
                                                ),
                                                borderRadius:
                                                    BorderRadius.circular(4),
                                              ),
                                              BarChartRodData(
                                                toY: p.expense,
                                                width: 10,
                                                color: AppColors.expense(
                                                  brightness,
                                                ),
                                                borderRadius:
                                                    BorderRadius.circular(4),
                                              ),
                                            ],
                                          );
                                        },
                                      ),
                                    ),
                                  ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                    SkeuoCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Category Breakdown',
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                          const SizedBox(height: 12),
                          if (provider.categoryBreakdown.isEmpty)
                            Text(
                              'No category spending recorded.',
                              style: Theme.of(context).textTheme.bodyMedium,
                            )
                          else
                            ...provider.categoryBreakdown.map(
                              (item) => Padding(
                                padding: const EdgeInsets.only(bottom: 10),
                                child: Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Text(item.category),
                                    Text(
                                      '${money(item.amount)} (${item.percentage.toStringAsFixed(1)}%)',
                                      style: Theme.of(context)
                                          .textTheme
                                          .titleMedium,
                                    ),
                                  ],
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                    if (provider.latestReport != null) ...[
                      SkeuoCard(
                        gradient: AppColors.balanceCardGradient,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              provider.latestReport!.title,
                              style: Theme.of(context).textTheme.titleMedium
                                  ?.copyWith(color: Colors.white),
                            ),
                            const SizedBox(height: 8),
                            Text(
                              'Savings Rate: ${provider.latestReport!.savingsRatePercent.toStringAsFixed(1)}%',
                              style: Theme.of(context).textTheme.headlineMedium
                                  ?.copyWith(color: Colors.white),
                            ),
                            const SizedBox(height: 8),
                            ...provider.latestReport!.highlights.map(
                              (h) => Padding(
                                padding: const EdgeInsets.only(bottom: 4),
                                child: Text(
                                  '• $h',
                                  style: Theme.of(context).textTheme.bodyMedium
                                      ?.copyWith(color: Colors.white70),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 14),
                    ],
                    TactileButton(
                      label: 'Generate Monthly Report',
                      isLoading: provider.isGeneratingReport,
                      icon: Icons.summarize_rounded,
                      onPressed: () async {
                        final report = await provider.generateReport();
                        if (context.mounted && report != null) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text('Monthly report generated'),
                            ),
                          );
                        }
                      },
                    ),
                  ],
                ),
        ),
      ),
    );
  }
}
