import 'package:client/core/network/api_exceptions.dart';
import 'package:client/core/network/token_manager.dart';
import 'package:client/core/storage/secure_storage.dart';
import 'package:client/data/models/user_model.dart';
import 'package:client/domain/repositories/auth_repository.dart';
import 'package:client/providers/auth_provider.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

class FakeAuthRepository implements AuthRepository {
  bool shouldFailLogin = false;
  UserModel currentUser = const UserModel(
    id: 'u1',
    name: 'Aarav Sharma',
    email: 'aarav@flowza.ai',
  );

  @override
  Future<AuthSessionResult> login({
    required String email,
    required String password,
  }) async {
    if (shouldFailLogin) {
      throw const UnauthorizedException(message: 'Invalid email or password');
    }
    return AuthSessionResult(
      user: currentUser,
      tokens: const TokenPair(accessToken: 'acc', refreshToken: 'ref'),
    );
  }

  @override
  Future<AuthSessionResult> register({
    required String name,
    required String email,
    required String password,
  }) async {
    return AuthSessionResult(
      user: UserModel(id: 'u2', name: name, email: email),
      tokens: const TokenPair(accessToken: 'acc2', refreshToken: 'ref2'),
    );
  }

  @override
  Future<AuthSessionResult> googleSignIn({
    required String idToken,
    String? accessToken,
  }) async {
    return AuthSessionResult(
      user: currentUser,
      tokens: const TokenPair(accessToken: 'g-acc', refreshToken: 'g-ref'),
    );
  }

  @override
  Future<void> logout() async {}

  @override
  Future<void> forgotPassword(String email) async {}

  @override
  Future<String?> verifyOtp({
    required String email,
    required String otp,
  }) async => 'reset-tok';

  @override
  Future<void> resetPassword({
    required String email,
    required String newPassword,
    String? otp,
    String? resetToken,
  }) async {}

  @override
  Future<UserModel> getCurrentUser() async => currentUser;

  @override
  Future<UserModel> updateProfile({
    String? name,
    String? currency,
    String? avatarUrl,
  }) async => currentUser.copyWith(name: name, currency: currency);

  @override
  Future<void> deleteAccount() async {}
}

class FakeGoogleClient implements GoogleSignInClient {
  @override
  Future<String?> signInAndGetIdToken() async => 'google-id-token-123';

  @override
  Future<void> signOut() async {}
}

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));

  test('login success, remember email, and logout', () async {
    final storage = InMemoryTokenStorage();
    final tokenManager = TokenManager(storage: storage);
    final auth = AuthProvider(
      repository: FakeAuthRepository(),
      tokenManager: tokenManager,
      googleClient: FakeGoogleClient(),
    );

    final ok = await auth.login(
      email: 'aarav@flowza.ai',
      password: 'Password1!',
      rememberMe: true,
    );

    expect(ok, isTrue);
    expect(auth.isAuthenticated, isTrue);
    expect(auth.user?.name, 'Aarav Sharma');
    expect(auth.rememberedEmail, 'aarav@flowza.ai');

    await auth.logout();
    expect(auth.isAuthenticated, isFalse);
    expect(auth.user, isNull);
  });

  test('login failure sets user-friendly error', () async {
    final repo = FakeAuthRepository()..shouldFailLogin = true;
    final auth = AuthProvider(
      repository: repo,
      tokenManager: TokenManager(storage: InMemoryTokenStorage()),
      googleClient: FakeGoogleClient(),
    );

    final ok = await auth.login(
      email: 'wrong@flowza.ai',
      password: 'wrongpassword',
    );

    expect(ok, isFalse);
    expect(auth.isAuthenticated, isFalse);
    expect(auth.error, 'Invalid email or password');
  });

  test('Google sign-in and expired session handling', () async {
    final auth = AuthProvider(
      repository: FakeAuthRepository(),
      tokenManager: TokenManager(storage: InMemoryTokenStorage()),
      googleClient: FakeGoogleClient(),
    );

    final ok = await auth.signInWithGoogle();
    expect(ok, isTrue);
    expect(auth.isAuthenticated, isTrue);

    await auth.handleSessionExpired();
    expect(auth.isAuthenticated, isFalse);
    expect(auth.error, contains('session expired'));
  });
}
