import '../../../core/constants/api_endpoints.dart';
import '../../../core/network/api_response.dart';
import '../../../core/network/dio_client.dart';
import '../../models/analytics_model.dart';

class AnalyticsRemoteDataSource {
  const AnalyticsRemoteDataSource(this._client);

  final DioClient _client;

  Future<DashboardSummaryModel> getDashboard() async {
    final res = await _client.get(
      ApiEndpoints.analyticsOverview,
      queryParameters: {'month': _currentMonth()},
    );
    return ApiResponse.parse(
      res.data,
      (json) => DashboardSummaryModel.fromJson(json as Map<String, dynamic>),
    ).data;
  }

  Future<List<MonthlyAnalyticsPoint>> getMonthlyAnalytics({
    int months = 6,
  }) async {
    final res = await _client.get(
      ApiEndpoints.analyticsTrendsMonthly,
      queryParameters: {'month': _currentMonth()},
    );
    return ApiResponse.parse(
      res.data,
      (json) => PaginatedResponse.fromJson(
        json,
        MonthlyAnalyticsPoint.fromJson,
        itemsKey: 'months',
      ).items,
    ).data;
  }

  Future<List<CategoryBreakdownItem>> getCategoryBreakdown({
    String period = 'monthly',
  }) async {
    final res = await _client.get(
      ApiEndpoints.analyticsCategories,
      queryParameters: {'month': _currentMonth()},
    );
    return ApiResponse.parse(res.data, (json) {
      final map = json as Map<String, dynamic>;
      final raw =
          (map['expenses'] ?? map['income'] ?? const <dynamic>[])
              as List<dynamic>;
      final rows = raw.whereType<Map<String, dynamic>>().toList();
      final total = rows.fold<double>(
        0,
        (sum, row) => sum + _number(row['total']),
      );
      return rows
          .map(
            (row) => CategoryBreakdownItem(
              category: (row['categoryName'] ?? row['name'] ?? 'Other')
                  .toString(),
              amount: _number(row['total']),
              percentage: total == 0 ? 0 : _number(row['total']) / total * 100,
            ),
          )
          .toList();
    }).data;
  }

  Future<FinancialReportModel> getMonthlyReport({int? month, int? year}) async {
    final res = await _client.get(
      ApiEndpoints.reportsMonthly,
      queryParameters: {'month': _monthQuery(month: month, year: year)},
    );
    return ApiResponse.parse(
      res.data,
      (json) => FinancialReportModel.fromJson(json as Map<String, dynamic>),
    ).data;
  }

  Future<FinancialReportModel> generateReport({int? month, int? year}) async {
    final res = await _client.get(
      ApiEndpoints.reportsMonthly,
      queryParameters: {'month': _monthQuery(month: month, year: year)},
    );
    return ApiResponse.parse(
      res.data,
      (json) => FinancialReportModel.fromJson(json as Map<String, dynamic>),
    ).data;
  }

  static String _currentMonth() {
    final now = DateTime.now();
    return _monthQuery(month: now.month, year: now.year)!;
  }

  static String? _monthQuery({int? month, int? year}) {
    if (month == null || year == null) return null;
    return '$year-${month.toString().padLeft(2, '0')}';
  }

  static double _number(dynamic value) {
    if (value is num) return value.toDouble();
    if (value is String) return double.tryParse(value) ?? 0;
    return 0;
  }
}
