import 'package:frontend/core/network/api_exceptions.dart';
import 'package:frontend/core/network/token_manager.dart';
import 'package:frontend/core/storage/secure_storage.dart';
import 'package:frontend/data/models/user_model.dart';
import 'package:frontend/domain/repositories/auth_repository.dart';
import 'package:frontend/providers/auth_provider.dart';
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
  Future<String> register({
    required String fullName,
    required String email,
    required String password,
  }) async => 'OTP sent successfully, please verify your email.';

  @override
  Future<AuthSessionResult> verifyEmail({
    required String email,
    required String otp,
  }) async => AuthSessionResult(
    user: UserModel(id: 'u2', name: 'Aarav Sharma', email: email),
    tokens: const TokenPair(accessToken: 'acc2', refreshToken: 'ref2'),
  );

  @override
  Future<String> resendOtp({required String email}) async =>
      'OTP resent successfully.';

  @override
  Future<AuthSessionResult> googleSignIn({required String idToken}) async {
    return AuthSessionResult(
      user: currentUser,
      tokens: const TokenPair(accessToken: 'g-acc', refreshToken: 'g-ref'),
    );
  }

  @override
  Future<void> logout() async {}

  @override
  Future<String?> forgotPassword(String email) async => 'raw-reset-tok';

  @override
  Future<void> resetPassword({
    required String token,
    required String otp,
    required String password,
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
  Future<UserModel> uploadProfileImage(String filePath) async =>
      currentUser.copyWith(avatarUrl: 'https://cdn.flowza.ai/avatar.jpg');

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

  test('register requires OTP verification before authenticating', () async {
    final auth = AuthProvider(
      repository: FakeAuthRepository(),
      tokenManager: TokenManager(storage: InMemoryTokenStorage()),
      googleClient: FakeGoogleClient(),
    );

    final registered = await auth.register(
      name: 'Aarav Sharma',
      email: 'aarav@flowza.ai',
      password: 'Password1!',
    );
    expect(registered, isTrue);
    expect(auth.status, AuthStatus.requiresVerification);
    expect(auth.pendingVerificationEmail, 'aarav@flowza.ai');

    final verified = await auth.verifyEmail(
      email: 'aarav@flowza.ai',
      otp: '123456',
    );
    expect(verified, isTrue);
    expect(auth.isAuthenticated, isTrue);
    expect(auth.pendingVerificationEmail, isNull);
  });

  test('forgotPassword stores reset token and resetPassword clears it', () async {
    final auth = AuthProvider(
      repository: FakeAuthRepository(),
      tokenManager: TokenManager(storage: InMemoryTokenStorage()),
      googleClient: FakeGoogleClient(),
    );

    final sent = await auth.forgotPassword('aarav@flowza.ai');
    expect(sent, isTrue);
    expect(auth.verifiedResetToken, 'raw-reset-tok');

    final resetOk = await auth.resetPassword(
      otp: '123456',
      newPassword: 'NewPassword1!',
    );
    expect(resetOk, isTrue);
    expect(auth.verifiedResetToken, isNull);
  });
}
