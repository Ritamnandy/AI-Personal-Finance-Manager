import 'package:dio/dio.dart';

import '../../../core/constants/api_endpoints.dart';
import '../../../core/network/api_response.dart';
import '../../../core/network/dio_client.dart';
import '../../models/category_model.dart';
import '../../models/transaction_model.dart';

class TransactionRemoteDataSource {
  const TransactionRemoteDataSource(this._client);

  final DioClient _client;

  Future<List<AccountOption>> getAccounts() async {
    final res = await _client.get(ApiEndpoints.accounts);
    return ApiResponse.parse(
      res.data,
      (json) => (json as List<dynamic>)
          .whereType<Map<String, dynamic>>()
          .map(AccountOption.fromJson)
          .toList(),
    ).data;
  }

  Future<PaginatedResponse<TransactionModel>> getTransactions(
    TransactionFilterParams params, {
    CancelToken? cancelToken,
  }) async {
    final res = await _client.get(
      ApiEndpoints.transactions,
      queryParameters: params.toQueryParameters(),
      cancelToken: cancelToken,
    );
    final response = res.data;
    if (response is Map<String, dynamic> && response['data'] is List) {
      final meta = response['meta'] is Map<String, dynamic>
          ? response['meta'] as Map<String, dynamic>
          : null;
      return PaginatedResponse.fromJson(
        response['data'],
        TransactionModel.fromJson,
        metadata: meta,
      );
    }
    return ApiResponse.parse(
      response,
      (json) => PaginatedResponse.fromJson(json, TransactionModel.fromJson),
    ).data;
  }

  Future<TransactionModel> createTransaction(TransactionModel tx) async {
    final res = await _client.post(
      ApiEndpoints.transactions,
      data: tx.toPayload(),
    );
    return ApiResponse.parse(
      res.data,
      (json) => TransactionModel.fromJson(json as Map<String, dynamic>),
    ).data;
  }

  Future<TransactionModel> updateTransaction(
    String id,
    TransactionModel tx,
  ) async {
    final res = await _client.patch(
      ApiEndpoints.transactionById(id),
      data: tx.toPayload(),
    );
    return ApiResponse.parse(
      res.data,
      (json) => TransactionModel.fromJson(json as Map<String, dynamic>),
    ).data;
  }

  Future<void> deleteTransaction(String id) async {
    await _client.delete(ApiEndpoints.transactionById(id));
  }

  Future<List<CategoryModel>> getCategories() async {
    final res = await _client.get(ApiEndpoints.categories);
    return ApiResponse.parse(
      res.data,
      (json) => PaginatedResponse.fromJson(
        json,
        CategoryModel.fromJson,
        itemsKey: 'categories',
      ).items,
    ).data;
  }

  Future<CategoryModel> createCategory(CategoryModel category) async {
    final res = await _client.post(
      ApiEndpoints.categories,
      data: category.toPayload(),
    );
    return ApiResponse.parse(
      res.data,
      (json) => CategoryModel.fromJson(json as Map<String, dynamic>),
    ).data;
  }

  Future<void> deleteCategory(String id) async {
    await _client.delete(ApiEndpoints.categoryById(id));
  }
}
