import '../../domain/repositories/analytics_repository.dart';
import '../datasources/remote/analytics_remote_datasource.dart';
import '../models/analytics_model.dart';

class AnalyticsRepositoryImpl implements AnalyticsRepository {
  const AnalyticsRepositoryImpl(this.remote);

  final AnalyticsRemoteDataSource remote;

  @override
  Future<DashboardSummaryModel> getDashboard() => remote.getDashboard();

  @override
  Future<List<MonthlyAnalyticsPoint>> getMonthlyAnalytics({int months = 6}) =>
      remote.getMonthlyAnalytics(months: months);

  @override
  Future<List<CategoryBreakdownItem>> getCategoryBreakdown({
    String period = 'monthly',
  }) => remote.getCategoryBreakdown(period: period);

  @override
  Future<FinancialReportModel> getMonthlyReport({int? month, int? year}) =>
      remote.getMonthlyReport(month: month, year: year);

  @override
  Future<FinancialReportModel> generateReport({int? month, int? year}) =>
      remote.generateReport(month: month, year: year);
}
