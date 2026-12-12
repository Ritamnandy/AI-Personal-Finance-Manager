import '../../data/models/analytics_model.dart';

abstract interface class AnalyticsRepository {
  Future<DashboardSummaryModel> getDashboard();
  Future<List<MonthlyAnalyticsPoint>> getMonthlyAnalytics({int months = 6});
  Future<List<CategoryBreakdownItem>> getCategoryBreakdown({
    String period = 'monthly',
  });
  Future<FinancialReportModel> getMonthlyReport({int? month, int? year});
  Future<FinancialReportModel> generateReport({int? month, int? year});
}
