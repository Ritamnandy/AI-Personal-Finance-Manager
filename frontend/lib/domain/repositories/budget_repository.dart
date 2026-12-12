import '../../data/models/budget_model.dart';

abstract interface class BudgetRepository {
  Future<BudgetOverviewModel> getBudgets({int? month, int? year});
  Future<BudgetModel> createBudget(BudgetModel budget);
  Future<BudgetModel> updateBudget(String id, BudgetModel budget);
  Future<void> deleteBudget(String id);
}
