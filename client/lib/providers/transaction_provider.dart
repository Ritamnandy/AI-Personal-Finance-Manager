import 'package:dio/dio.dart';
import 'package:material_ui/material_ui.dart';

import '../core/constants/app_constants.dart';
import '../core/network/api_exceptions.dart';
import '../data/models/transaction_model.dart';
import '../domain/repositories/transaction_repository.dart';

class TransactionProvider extends ChangeNotifier {
  TransactionProvider({required this._repository, this.onMutated});

  final TransactionRepository _repository;
  final Future<void> Function()? onMutated;

  final List<TransactionModel> _items = [];
  List<AccountOption> _accounts = const [];
  TransactionType? _typeFilter;
  String? _categoryIdFilter;
  String _searchQuery = '';
  DateTimeRange? _dateRange;

  int _page = 1;
  bool _hasMore = true;
  bool _isLoading = false;
  bool _isLoadingMore = false;
  bool _isMutating = false;
  String? _error;
  CancelToken? _activeCancelToken;

  Future<void> loadAccounts() async {
    try {
      _accounts = await _repository.getAccounts();
      notifyListeners();
    } on ApiException catch (e) {
      _error = e.message;
      notifyListeners();
    } catch (_) {
      _error = 'Unable to load accounts.';
      notifyListeners();
    }
  }

  List<TransactionModel> get items {
    final query = _searchQuery.trim().toLowerCase();
    if (query.isEmpty) return List.unmodifiable(_items);
    return List.unmodifiable(
      _items.where(
        (item) =>
            item.description.toLowerCase().contains(query) ||
            item.categoryName.toLowerCase().contains(query) ||
            item.account.toLowerCase().contains(query),
      ),
    );
  }

  List<AccountOption> get accounts => List.unmodifiable(_accounts);
  TransactionType? get typeFilter => _typeFilter;
  String? get categoryIdFilter => _categoryIdFilter;
  String get searchQuery => _searchQuery;
  DateTimeRange? get dateRange => _dateRange;
  bool get hasMore => _hasMore;
  bool get isLoading => _isLoading;
  bool get isLoadingMore => _isLoadingMore;
  bool get isMutating => _isMutating;
  String? get error => _error;

  Future<void> loadTransactions({bool refresh = true}) async {
    if (refresh) {
      _activeCancelToken?.cancel('Superseded by newer query');
      _activeCancelToken = CancelToken();
      _page = 1;
      _hasMore = true;
      _isLoading = true;
      _error = null;
      notifyListeners();
    } else {
      if (_isLoadingMore || !_hasMore) return;
      _isLoadingMore = true;
      notifyListeners();
    }

    try {
      final response = await _repository.getTransactions(
        TransactionFilterParams(
          page: _page,
          limit: AppConstants.defaultPageSize,
          type: _typeFilter,
          categoryId: _categoryIdFilter,
          search: _searchQuery,
          startDate: _dateRange?.start,
          endDate: _dateRange?.end,
        ),
        cancelToken: _activeCancelToken,
      );

      if (refresh) {
        _items
          ..clear()
          ..addAll(response.items);
      } else {
        _items.addAll(response.items);
      }
      _hasMore = response.hasMore;
      if (response.hasMore) _page += 1;
    } on RequestCancelledException {
      return;
    } on ApiException catch (e) {
      _error = e.message;
    } catch (_) {
      _error = 'Unable to load transactions.';
    } finally {
      _isLoading = false;
      _isLoadingMore = false;
      notifyListeners();
    }
  }

  void setTypeFilter(TransactionType? type) {
    if (_typeFilter == type) return;
    _typeFilter = type;
    loadTransactions(refresh: true);
  }

  void setCategoryFilter(String? categoryId) {
    if (_categoryIdFilter == categoryId) return;
    _categoryIdFilter = categoryId;
    loadTransactions(refresh: true);
  }

  void setSearchQuery(String query) {
    if (_searchQuery == query) return;
    _searchQuery = query;
    loadTransactions(refresh: true);
  }

  void setDateRange(DateTimeRange? range) {
    _dateRange = range;
    loadTransactions(refresh: true);
  }

  void clearFilters() {
    _typeFilter = null;
    _categoryIdFilter = null;
    _searchQuery = '';
    _dateRange = null;
    loadTransactions(refresh: true);
  }

  Future<bool> createTransaction(TransactionModel tx) async {
    _isMutating = true;
    _error = null;
    notifyListeners();
    try {
      final created = await _repository.createTransaction(tx);
      _items.insert(0, created);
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

  Future<bool> updateTransaction(String id, TransactionModel tx) async {
    _isMutating = true;
    _error = null;
    notifyListeners();
    try {
      final updated = await _repository.updateTransaction(id, tx);
      final idx = _items.indexWhere((e) => e.id == id);
      if (idx != -1) _items[idx] = updated;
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

  Future<bool> deleteTransaction(String id) async {
    _isMutating = true;
    _error = null;
    notifyListeners();
    try {
      await _repository.deleteTransaction(id);
      _items.removeWhere((e) => e.id == id);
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

  @override
  void dispose() {
    _activeCancelToken?.cancel();
    super.dispose();
  }
}
