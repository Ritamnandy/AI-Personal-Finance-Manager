import '../../core/network/token_manager.dart';
import '../../domain/repositories/auth_repository.dart';
import '../datasources/remote/auth_remote_datasource.dart';
import '../datasources/remote/user_remote_datasource.dart';
import '../models/user_model.dart';

class AuthRepositoryImpl implements AuthRepository {
  const AuthRepositoryImpl({
    required this.remote,
    required this.userRemote,
    required this.tokenManager,
  });

  final AuthRemoteDataSource remote;
  final UserRemoteDataSource userRemote;
  final TokenManager tokenManager;

  @override
  Future<AuthSessionResult> register({
    required String name,
    required String email,
    required String password,
  }) async {
    final result = await remote.register(
      name: name,
      email: email,
      password: password,
    );
    await tokenManager.saveTokens(result.tokens);
    return result;
  }

  @override
  Future<AuthSessionResult> login({
    required String email,
    required String password,
  }) async {
    final result = await remote.login(email: email, password: password);
    await tokenManager.saveTokens(result.tokens);
    return result;
  }

  @override
  Future<AuthSessionResult> googleSignIn({
    required String idToken,
    String? accessToken,
  }) async {
    final result = await remote.googleSignIn(
      idToken: idToken,
      accessToken: accessToken,
    );
    await tokenManager.saveTokens(result.tokens);
    return result;
  }

  @override
  Future<void> logout() async {
    final refreshToken = await tokenManager.getRefreshToken();
    try {
      await remote.logout(refreshToken);
    } finally {
      await tokenManager.clearTokens();
    }
  }

  @override
  Future<void> forgotPassword(String email) => remote.forgotPassword(email);

  @override
  Future<String?> verifyOtp({required String email, required String otp}) =>
      remote.verifyOtp(email: email, otp: otp);

  @override
  Future<void> resetPassword({
    required String email,
    required String newPassword,
    String? otp,
    String? resetToken,
  }) => remote.resetPassword(
    email: email,
    newPassword: newPassword,
    otp: otp,
    resetToken: resetToken,
  );

  @override
  Future<UserModel> getCurrentUser() => remote.getCurrentUser();

  @override
  Future<UserModel> updateProfile({
    String? name,
    String? currency,
    String? avatarUrl,
  }) => userRemote.updateProfile(
    name: name,
    currency: currency,
    avatarUrl: avatarUrl,
  );

  @override
  Future<void> deleteAccount() async {
    await userRemote.deleteAccount();
    await tokenManager.clearTokens();
  }
}
