import 'package:dio/dio.dart';

import '../../core/network/api_response.dart';
import '../../data/models/category_model.dart';
import '../../data/models/transaction_model.dart';

abstract interface class TransactionRepository {
  Future<List<AccountOption>> getAccounts();
  Future<PaginatedResponse<TransactionModel>> getTransactions(
    TransactionFilterParams params, {
    CancelToken? cancelToken,
  });

  Future<TransactionModel> createTransaction(TransactionModel tx);

  Future<TransactionModel> updateTransaction(String id, TransactionModel tx);

  Future<void> deleteTransaction(String id);

  Future<List<CategoryModel>> getCategories();

  Future<CategoryModel> createCategory(CategoryModel category);

  Future<void> deleteCategory(String id);
}
