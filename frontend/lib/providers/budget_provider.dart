import 'package:material_ui/material_ui.dart';

import '../core/network/api_exceptions.dart';
import '../data/models/budget_model.dart';
import '../domain/repositories/budget_repository.dart';

class BudgetProvider extends ChangeNotifier {
  BudgetProvider({required this._repository, this.onMutated});

  final BudgetRepository _repository;
  final Future<void> Function()? onMutated;

  BudgetOverviewModel? _overview;
  int _selectedMonth = DateTime.now().month;
  int _selectedYear = DateTime.now().year;
  bool _isLoading = false;
  bool _isMutating = false;
  String? _error;

  BudgetOverviewModel? get overview => _overview;
  List<BudgetModel> get budgets => _overview?.budgets ?? const [];
  double get totalBudget => _overview?.totalBudget ?? 0.0;
  double get totalSpent => _overview?.totalSpent ?? 0.0;
  double get totalRemaining => _overview?.totalRemaining ?? 0.0;
  int get selectedMonth => _selectedMonth;
  int get selectedYear => _selectedYear;
  bool get isLoading => _isLoading;
  bool get isMutating => _isMutating;
  String? get error => _error;

  Future<void> loadBudgets({int? month, int? year}) async {
    if (month != null) _selectedMonth = month;
    if (year != null) _selectedYear = year;
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      _overview = await _repository.getBudgets(
        month: _selectedMonth,
        year: _selectedYear,
      );
    } on ApiException catch (e) {
      _error = e.message;
    } catch (_) {
      _error = 'Unable to load budgets.';
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<bool> createBudget(BudgetModel budget) async {
    _isMutating = true;
    _error = null;
    notifyListeners();
    try {
      await _repository.createBudget(budget);
      await loadBudgets();
      await onMutated?.call();
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      return false;
    } finally {
      _isMutating = false;
      notifyListeners();
    }
  }

  Future<bool> updateBudget(String id, BudgetModel budget) async {
    _isMutating = true;
    _error = null;
    notifyListeners();
    try {
      await _repository.updateBudget(id, budget);
      await loadBudgets();
      await onMutated?.call();
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      return false;
    } finally {
      _isMutating = false;
      notifyListeners();
    }
  }

  Future<bool> deleteBudget(String id) async {
    _isMutating = true;
    _error = null;
    notifyListeners();
    try {
      await _repository.deleteBudget(id);
      await loadBudgets();
      await onMutated?.call();
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      return false;
    } finally {
      _isMutating = false;
      notifyListeners();
    }
  }
}
