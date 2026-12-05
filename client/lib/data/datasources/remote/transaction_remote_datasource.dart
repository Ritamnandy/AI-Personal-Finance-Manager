import 'package:dio/dio.dart';

import '../../../core/constants/api_endpoints.dart';
import '../../../core/network/api_response.dart';
import '../../../core/network/dio_client.dart';
import '../../models/category_model.dart';
import '../../models/transaction_model.dart';

class TransactionRemoteDataSource {
  const TransactionRemoteDataSource(this._client);

  final DioClient _client;

  Future<PaginatedResponse<TransactionModel>> getTransactions(
    TransactionFilterParams params, {
    CancelToken? cancelToken,
  }) async {
    final res = await _client.get(
      ApiEndpoints.transactions,
      queryParameters: params.toQueryParameters(),
      cancelToken: cancelToken,
    );
    return ApiResponse.parse(
      res.data,
      (json) => PaginatedResponse.fromJson(
        json,
        TransactionModel.fromJson,
        itemsKey: 'transactions',
      ),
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
