import 'package:material_ui/material_ui.dart';

import '../core/network/api_exceptions.dart';
import '../data/models/category_model.dart';
import '../domain/repositories/transaction_repository.dart';

class CategoryProvider extends ChangeNotifier {
  CategoryProvider({required this._repository});

  final TransactionRepository _repository;

  List<CategoryModel> _categories = [];
  String _search = '';
  bool _isLoading = false;
  String? _error;

  List<CategoryModel> get categories {
    if (_search.trim().isEmpty) return List.unmodifiable(_categories);
    final q = _search.toLowerCase();
    return _categories.where((c) => c.name.toLowerCase().contains(q)).toList();
  }

  bool get isLoading => _isLoading;
  String? get error => _error;

  void setSearch(String query) {
    _search = query;
    notifyListeners();
  }

  Future<void> loadCategories() async {
    if (_isLoading) return;
    _isLoading = true;
    _error = null;
    notifyListeners();
    try {
      _categories = await _repository.getCategories();
    } on ApiException catch (e) {
      _error = e.message;
    } catch (_) {
      _error = 'Unable to load categories.';
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<bool> createCategory(CategoryModel category) async {
    try {
      final created = await _repository.createCategory(category);
      _categories = [..._categories, created];
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      notifyListeners();
      return false;
    }
  }

  Future<bool> deleteCategory(String id) async {
    try {
      await _repository.deleteCategory(id);
      _categories = _categories.where((c) => c.id != id).toList();
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      notifyListeners();
      return false;
    }
  }
}
