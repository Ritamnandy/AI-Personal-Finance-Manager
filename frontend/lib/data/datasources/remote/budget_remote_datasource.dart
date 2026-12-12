import '../../../core/constants/api_endpoints.dart';
import '../../../core/network/api_response.dart';
import '../../../core/network/dio_client.dart';
import '../../models/budget_model.dart';

class BudgetRemoteDataSource {
  const BudgetRemoteDataSource(this._client);

  final DioClient _client;

  Future<BudgetOverviewModel> getBudgets({int? month, int? year}) async {
    final res = await _client.get(
      ApiEndpoints.budgetsSummary,
      queryParameters: {
        'month': month != null && year != null
            ? '$year-${month.toString().padLeft(2, '0')}'
            : null,
      },
    );
    return ApiResponse.parse(res.data, BudgetOverviewModel.fromJson).data;
  }

  Future<BudgetModel> createBudget(BudgetModel budget) async {
    final res = await _client.post(
      ApiEndpoints.budgets,
      data: budget.toPayload(),
    );
    return ApiResponse.parse(
      res.data,
      (json) => BudgetModel.fromJson(json as Map<String, dynamic>),
    ).data;
  }

  Future<BudgetModel> updateBudget(String id, BudgetModel budget) async {
    final res = await _client.patch(
      ApiEndpoints.budgetById(id),
      data: budget.toPayload(),
    );
    return ApiResponse.parse(
      res.data,
      (json) => BudgetModel.fromJson(json as Map<String, dynamic>),
    ).data;
  }

  Future<void> deleteBudget(String id) async {
    await _client.delete(ApiEndpoints.budgetById(id));
  }
}
