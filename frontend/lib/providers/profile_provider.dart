import 'package:material_ui/material_ui.dart';

import '../core/network/api_exceptions.dart';
import '../data/models/user_model.dart';
import '../domain/repositories/auth_repository.dart';

class ProfileProvider extends ChangeNotifier {
  ProfileProvider({required this._repository});

  final AuthRepository _repository;

  bool _isSaving = false;
  String? _error;

  bool get isSaving => _isSaving;
  String? get error => _error;

  Future<UserModel?> updateProfile({
    String? name,
    String? currency,
    String? avatarUrl,
  }) async {
    _isSaving = true;
    _error = null;
    notifyListeners();

    try {
      return await _repository.updateProfile(
        name: name,
        currency: currency,
        avatarUrl: avatarUrl,
      );
    } on ApiException catch (e) {
      _error = e.message;
      return null;
    } finally {
      _isSaving = false;
      notifyListeners();
    }
  }

  Future<UserModel?> uploadProfileImage(String filePath) async {
    _isSaving = true;
    _error = null;
    notifyListeners();

    try {
      return await _repository.uploadProfileImage(filePath);
    } on ApiException catch (e) {
      _error = e.message;
      return null;
    } finally {
      _isSaving = false;
      notifyListeners();
    }
  }

  Future<bool> deleteAccount() async {
    _isSaving = true;
    _error = null;
    notifyListeners();

    try {
      await _repository.deleteAccount();
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      return false;
    } finally {
      _isSaving = false;
      notifyListeners();
    }
  }
}
