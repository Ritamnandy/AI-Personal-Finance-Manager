import 'package:material_ui/material_ui.dart';

import '../core/network/api_exceptions.dart';
import '../data/models/analytics_model.dart';
import '../domain/repositories/analytics_repository.dart';

class AnalyticsProvider extends ChangeNotifier {
  AnalyticsProvider({required this._repository});

  final AnalyticsRepository _repository;

  List<MonthlyAnalyticsPoint> _monthlyPoints = [];
  List<CategoryBreakdownItem> _categoryBreakdown = [];
  FinancialReportModel? _latestReport;
  String _selectedPeriod = 'monthly';
  bool _isLoading = false;
  bool _isGeneratingReport = false;
  String? _error;

  List<MonthlyAnalyticsPoint> get monthlyPoints => _monthlyPoints;
  List<CategoryBreakdownItem> get categoryBreakdown => _categoryBreakdown;
  FinancialReportModel? get latestReport => _latestReport;
  String get selectedPeriod => _selectedPeriod;
  bool get isLoading => _isLoading;
  bool get isGeneratingReport => _isGeneratingReport;
  String? get error => _error;

  Future<void> loadAnalytics({String? period}) async {
    if (period != null) _selectedPeriod = period;
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final results = await Future.wait([
        _repository.getMonthlyAnalytics(months: 6),
        _repository.getCategoryBreakdown(period: _selectedPeriod),
      ]);
      _monthlyPoints = results[0] as List<MonthlyAnalyticsPoint>;
      _categoryBreakdown = results[1] as List<CategoryBreakdownItem>;
    } on ApiException catch (e) {
      _error = e.message;
    } catch (_) {
      _error = 'Unable to load financial analytics.';
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> loadMonthlyReport({int? month, int? year}) async {
    _isLoading = true;
    _error = null;
    notifyListeners();
    try {
      _latestReport = await _repository.getMonthlyReport(
        month: month,
        year: year,
      );
    } on ApiException catch (e) {
      _error = e.message;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<FinancialReportModel?> generateReport({int? month, int? year}) async {
    _isGeneratingReport = true;
    _error = null;
    notifyListeners();
    try {
      _latestReport = await _repository.generateReport(
        month: month,
        year: year,
      );
      return _latestReport;
    } on ApiException catch (e) {
      _error = e.message;
      return null;
    } finally {
      _isGeneratingReport = false;
      notifyListeners();
    }
  }
}
