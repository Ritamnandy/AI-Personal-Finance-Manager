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
  Future<String> register({
    required String fullName,
    required String email,
    required String password,
  }) => remote.register(fullName: fullName, email: email, password: password);

  @override
  Future<AuthSessionResult> verifyEmail({
    required String email,
    required String otp,
  }) async {
    final result = await remote.verifyEmail(email: email, otp: otp);
    await tokenManager.saveTokens(result.tokens);
    return result;
  }

  @override
  Future<String> resendOtp({required String email}) =>
      remote.resendOtp(email: email);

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
  Future<AuthSessionResult> googleSignIn({required String idToken}) async {
    final result = await remote.googleSignIn(idToken: idToken);
    await tokenManager.saveTokens(result.tokens);
    return result;
  }

  @override
  Future<void> logout() async {
    try {
      await remote.logout();
    } finally {
      await tokenManager.clearTokens();
    }
  }

  @override
  Future<String?> forgotPassword(String email) => remote.forgotPassword(email);

  @override
  Future<void> resetPassword({
    required String token,
    required String otp,
    required String password,
  }) => remote.resetPassword(token: token, otp: otp, password: password);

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
  Future<UserModel> uploadProfileImage(String filePath) =>
      userRemote.uploadProfileImage(filePath);

  @override
  Future<void> deleteAccount() async {
    await userRemote.deleteAccount();
    await tokenManager.clearTokens();
  }
}
