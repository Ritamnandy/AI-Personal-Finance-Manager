import '../../../core/constants/api_endpoints.dart';
import '../../../core/network/api_response.dart';
import '../../../core/network/dio_client.dart';
import '../../models/analytics_model.dart';

class AnalyticsRemoteDataSource {
  const AnalyticsRemoteDataSource(this._client);

  final DioClient _client;

  Future<DashboardSummaryModel> getDashboard() async {
    final res = await _client.get(ApiEndpoints.analyticsOverview);
    return ApiResponse.parse(
      res.data,
      (json) => DashboardSummaryModel.fromJson(json as Map<String, dynamic>),
    ).data;
  }

  Future<List<MonthlyAnalyticsPoint>> getMonthlyAnalytics({
    int months = 6,
  }) async {
    final res = await _client.get(
      ApiEndpoints.analyticsMonthly,
      queryParameters: {'months': months},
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
      queryParameters: {'period': period},
    );
    return ApiResponse.parse(
      res.data,
      (json) => PaginatedResponse.fromJson(
        json,
        CategoryBreakdownItem.fromJson,
        itemsKey: 'categories',
      ).items,
    ).data;
  }

  Future<FinancialReportModel> getMonthlyReport({int? month, int? year}) async {
    final res = await _client.get(
      ApiEndpoints.reportsMonthly,
      queryParameters: {'month': ?month, 'year': ?year},
    );
    return ApiResponse.parse(
      res.data,
      (json) => FinancialReportModel.fromJson(json as Map<String, dynamic>),
    ).data;
  }

  Future<FinancialReportModel> generateReport({int? month, int? year}) async {
    final formattedMonth = (month != null && year != null)
        ? '$year-${month.toString().padLeft(2, '0')}'
        : null;
    final res = await _client.get(
      ApiEndpoints.reportsMonthly,
      queryParameters: {if (formattedMonth != null) 'month': formattedMonth},
    );
    return ApiResponse.parse(
      res.data,
      (json) => FinancialReportModel.fromJson(json as Map<String, dynamic>),
    ).data;
  }
}
