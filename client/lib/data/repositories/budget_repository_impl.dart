import '../../domain/repositories/budget_repository.dart';
import '../datasources/remote/budget_remote_datasource.dart';
import '../models/budget_model.dart';

class BudgetRepositoryImpl implements BudgetRepository {
  const BudgetRepositoryImpl(this.remote);

  final BudgetRemoteDataSource remote;

  @override
  Future<BudgetOverviewModel> getBudgets({int? month, int? year}) =>
      remote.getBudgets(month: month, year: year);

  @override
  Future<BudgetModel> createBudget(BudgetModel budget) =>
      remote.createBudget(budget);

  @override
  Future<BudgetModel> updateBudget(String id, BudgetModel budget) =>
      remote.updateBudget(id, budget);

  @override
  Future<void> deleteBudget(String id) => remote.deleteBudget(id);
}
