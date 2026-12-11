import 'package:dio/dio.dart';

import '../../core/network/api_response.dart';
import '../../domain/repositories/transaction_repository.dart';
import '../datasources/remote/transaction_remote_datasource.dart';
import '../models/category_model.dart';
import '../models/transaction_model.dart';

class TransactionRepositoryImpl implements TransactionRepository {
  const TransactionRepositoryImpl(this.remote);

  final TransactionRemoteDataSource remote;

  @override
  Future<List<AccountOption>> getAccounts() => remote.getAccounts();

  @override
  Future<PaginatedResponse<TransactionModel>> getTransactions(
    TransactionFilterParams params, {
    CancelToken? cancelToken,
  }) => remote.getTransactions(params, cancelToken: cancelToken);

  @override
  Future<TransactionModel> createTransaction(TransactionModel tx) =>
      remote.createTransaction(tx);

  @override
  Future<TransactionModel> updateTransaction(String id, TransactionModel tx) =>
      remote.updateTransaction(id, tx);

  @override
  Future<void> deleteTransaction(String id) => remote.deleteTransaction(id);

  @override
  Future<List<CategoryModel>> getCategories() => remote.getCategories();

  @override
  Future<CategoryModel> createCategory(CategoryModel category) =>
      remote.createCategory(category);

  @override
  Future<void> deleteCategory(String id) => remote.deleteCategory(id);
}
