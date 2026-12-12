import 'package:google_sign_in/google_sign_in.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../core/constants/app_constants.dart';
import '../core/network/api_exceptions.dart';
import '../core/network/token_manager.dart';
import '../data/models/user_model.dart';
import '../domain/repositories/auth_repository.dart';

enum AuthStatus {
  unknown,
  unauthenticated,
  authenticated,
  requiresVerification,
}

/// Abstraction for Google Sign-In to keep [AuthProvider] testable.
abstract interface class GoogleSignInClient {
  Future<String?> signInAndGetIdToken();
  Future<void> signOut();
}

class DefaultGoogleSignInClient implements GoogleSignInClient {
  bool _initialized = false;

  Future<void> _ensureInitialized() async {
    if (_initialized) return;
    await GoogleSignIn.instance.initialize(
      serverClientId: AppConstants.googleServerClientId.isNotEmpty
          ? AppConstants.googleServerClientId
          : null,
    );
    _initialized = true;
  }

  @override
  Future<String?> signInAndGetIdToken() async {
    await _ensureInitialized();
    final account = await GoogleSignIn.instance.authenticate();
    return account.authentication.idToken;
  }

  @override
  Future<void> signOut() async {
    try {
      await _ensureInitialized();
      await GoogleSignIn.instance.signOut();
    } catch (_) {
      // Ignore sign-out cleanup errors when not signed in.
    }
  }
}

class AuthProvider extends ChangeNotifier {
  AuthProvider({
    required this._repository,
    required this._tokenManager,
    GoogleSignInClient? googleClient,
  }) : _googleClient = googleClient ?? DefaultGoogleSignInClient();

  static const _rememberedEmailKey = 'flowza_remembered_email';
  static const _onboardingDoneKey = 'flowza_onboarding_done';

  final AuthRepository _repository;
  final TokenManager _tokenManager;
  final GoogleSignInClient _googleClient;

  AuthStatus _status = AuthStatus.unknown;
  UserModel? _user;
  bool _isLoading = false;
  String? _error;
  String? _rememberedEmail;
  bool _onboardingCompleted = false;
  String? _pendingVerificationEmail;
  String? _pendingResetEmail;
  String? _verifiedResetToken;

  AuthStatus get status => _status;
  UserModel? get user => _user;
  bool get isAuthenticated => _status == AuthStatus.authenticated;
  bool get isLoading => _isLoading;
  String? get error => _error;
  String? get rememberedEmail => _rememberedEmail;
  bool get onboardingCompleted => _onboardingCompleted;
  String? get pendingVerificationEmail => _pendingVerificationEmail;
  String? get pendingResetEmail => _pendingResetEmail;
  String? get verifiedResetToken => _verifiedResetToken;

  void clearError() {
    if (_error != null) {
      _error = null;
      notifyListeners();
    }
  }

  Future<void> initialize() async {
    final prefs = await SharedPreferences.getInstance();
    _rememberedEmail = prefs.getString(_rememberedEmailKey);
    _onboardingCompleted = prefs.getBool(_onboardingDoneKey) ?? false;

    final hasTokens = await _tokenManager.hasTokens();
    if (!hasTokens) {
      _status = AuthStatus.unauthenticated;
      notifyListeners();
      return;
    }

    try {
      _user = await _repository.getCurrentUser();
      _status = AuthStatus.authenticated;
    } on UnauthorizedException {
      await _tokenManager.clearTokens();
      _user = null;
      _status = AuthStatus.unauthenticated;
    } on ApiException {
      // Keep tokens on transient network errors, but require sign-in if no user loaded.
      _status = AuthStatus.unauthenticated;
    }
    notifyListeners();
  }

  Future<void> completeOnboarding() async {
    _onboardingCompleted = true;
    notifyListeners();
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_onboardingDoneKey, true);
  }

  Future<bool> login({
    required String email,
    required String password,
    bool rememberMe = false,
  }) async {
    _setLoading(true);
    try {
      final result = await _repository.login(email: email, password: password);
      _user = result.user;
      _status = result.requiresEmailVerification
          ? AuthStatus.requiresVerification
          : AuthStatus.authenticated;

      final prefs = await SharedPreferences.getInstance();
      if (rememberMe) {
        _rememberedEmail = email;
        await prefs.setString(_rememberedEmailKey, email);
      } else {
        _rememberedEmail = null;
        await prefs.remove(_rememberedEmailKey);
      }
      _setLoading(false);
      return true;
    } on ApiException catch (e) {
      _setError(e.message);
      return false;
    } catch (_) {
      _setError('Unable to sign in. Please try again.');
      return false;
    }
  }

  Future<bool> register({
    required String name,
    required String email,
    required String password,
  }) async {
    _setLoading(true);
    try {
      await _repository.register(
        fullName: name,
        email: email,
        password: password,
      );
      _pendingVerificationEmail = email;
      _status = AuthStatus.requiresVerification;
      _setLoading(false);
      return true;
    } on ApiException catch (e) {
      _setError(e.message);
      return false;
    } catch (_) {
      _setError('Unable to create account. Please try again.');
      return false;
    }
  }

  Future<bool> verifyEmail({required String email, required String otp}) async {
    _setLoading(true);
    try {
      final result = await _repository.verifyEmail(email: email, otp: otp);
      _user = result.user;
      _pendingVerificationEmail = null;
      _status = AuthStatus.authenticated;
      _setLoading(false);
      return true;
    } on ApiException catch (e) {
      _setError(e.message);
      return false;
    } catch (_) {
      _setError('Invalid or expired verification code.');
      return false;
    }
  }

  Future<bool> resendVerificationOtp(String email) async {
    _setLoading(true);
    try {
      await _repository.resendOtp(email: email);
      _setLoading(false);
      return true;
    } on ApiException catch (e) {
      _setError(e.message);
      return false;
    } catch (_) {
      _setError('Unable to resend verification code. Please try again.');
      return false;
    }
  }

  void cancelVerification() {
    _pendingVerificationEmail = null;
    _status = AuthStatus.unauthenticated;
    _error = null;
    notifyListeners();
  }

  Future<bool> signInWithGoogle() async {
    _setLoading(true);
    try {
      final idToken = await _googleClient.signInAndGetIdToken();
      if (idToken == null || idToken.isEmpty) {
        _setError('Google sign-in did not return a valid ID token.');
        return false;
      }
      final result = await _repository.googleSignIn(idToken: idToken);
      _user = result.user;
      _status = AuthStatus.authenticated;
      _setLoading(false);
      return true;
    } on ApiException catch (e) {
      _setError(e.message);
      return false;
    } catch (_) {
      _setError('Google sign-in was cancelled or failed.');
      return false;
    }
  }

  Future<bool> forgotPassword(String email) async {
    _setLoading(true);
    try {
      _verifiedResetToken = await _repository.forgotPassword(email);
      _pendingResetEmail = email;
      _setLoading(false);
      return true;
    } on ApiException catch (e) {
      _setError(e.message);
      return false;
    } catch (_) {
      _setError('Unable to send reset instructions.');
      return false;
    }
  }

  Future<bool> resetPassword({
    required String otp,
    required String newPassword,
    String? token,
  }) async {
    final resetToken = token ?? _verifiedResetToken;
    if (resetToken == null || resetToken.isEmpty) {
      _setError('Reset session expired. Please request a new code.');
      return false;
    }
    _setLoading(true);
    try {
      await _repository.resetPassword(
        token: resetToken,
        otp: otp,
        password: newPassword,
      );
      _pendingResetEmail = null;
      _verifiedResetToken = null;
      _setLoading(false);
      return true;
    } on ApiException catch (e) {
      _setError(e.message);
      return false;
    } catch (_) {
      _setError('Unable to reset password. Please try again.');
      return false;
    }
  }

  Future<void> logout() async {
    _setLoading(true);
    try {
      await _repository.logout();
      await _googleClient.signOut();
    } catch (_) {
      await _tokenManager.clearTokens();
    } finally {
      _user = null;
      _status = AuthStatus.unauthenticated;
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> handleSessionExpired() async {
    _user = null;
    _status = AuthStatus.unauthenticated;
    _error = 'Your session expired. Please sign in again.';
    notifyListeners();
  }

  Future<void> completeAccountDeletion() async {
    await _googleClient.signOut();
    _user = null;
    _pendingVerificationEmail = null;
    _pendingResetEmail = null;
    _verifiedResetToken = null;
    _error = null;
    _status = AuthStatus.unauthenticated;
    notifyListeners();
  }

  void updateLocalUser(UserModel updated) {
    _user = updated;
    notifyListeners();
  }

  void markEmailVerified() {
    if (_user != null) {
      _user = _user!.copyWith(emailVerified: true);
    }
    _status = AuthStatus.authenticated;
    notifyListeners();
  }

  void _setLoading(bool loading) {
    _isLoading = loading;
    if (loading) _error = null;
    notifyListeners();
  }

  void _setError(String message) {
    _isLoading = false;
    _error = message;
    notifyListeners();
  }
}
