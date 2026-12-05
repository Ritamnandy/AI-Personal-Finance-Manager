import 'package:material_ui/material_ui.dart';

import '../core/network/api_exceptions.dart';
import '../data/models/analytics_model.dart';
import '../data/models/transaction_model.dart';
import '../domain/repositories/analytics_repository.dart';

/// Single source of truth for dashboard financial summary state.
class FinanceProvider extends ChangeNotifier {
  FinanceProvider({required this._analyticsRepository});

  final AnalyticsRepository _analyticsRepository;

  DashboardSummaryModel? _summary;
  bool _isLoading = false;
  bool _hideBalances = false;
  String? _error;

  DashboardSummaryModel? get summary => _summary;
  bool get isLoading => _isLoading;
  bool get hideBalances => _hideBalances;
  String? get error => _error;

  double get totalBalance => _summary?.totalBalance ?? 0.0;
  double get totalIncome => _summary?.totalIncome ?? 0.0;
  double get totalExpense => _summary?.totalExpense ?? 0.0;
  double get totalSavings => _summary?.totalSavings ?? 0.0;
  double get monthlyGrowthPercent => _summary?.monthlyGrowthPercent ?? 0.0;
  String get aiInsight =>
      _summary?.aiInsight ??
      'Connect your backend or add a transaction to unlock AI insights.';
  List<double> get weeklySpending => _summary?.weeklySpending ?? const [];
  List<TransactionModel> get recentTransactions =>
      _summary?.recentTransactions ?? const [];

  void toggleBalanceVisibility() {
    _hideBalances = !_hideBalances;
    notifyListeners();
  }

  Future<void> loadDashboard() async {
    if (_isLoading) return;
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      _summary = await _analyticsRepository.getDashboard();
    } on ApiException catch (e) {
      _error = e.message;
    } catch (_) {
      _error = 'Unable to load dashboard summary.';
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  void clear() {
    _summary = null;
    _error = null;
    notifyListeners();
  }
}
