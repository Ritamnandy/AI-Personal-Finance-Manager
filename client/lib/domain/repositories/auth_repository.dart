import '../../data/models/user_model.dart';

abstract interface class AuthRepository {
  Future<AuthSessionResult> register({
    required String name,
    required String email,
    required String password,
  });

  Future<AuthSessionResult> login({
    required String email,
    required String password,
  });

  Future<AuthSessionResult> googleSignIn({
    required String idToken,
    String? accessToken,
  });

  Future<void> logout();

  Future<void> forgotPassword(String email);

  Future<String?> verifyOtp({required String email, required String otp});

  Future<void> resetPassword({
    required String email,
    required String newPassword,
    String? otp,
    String? resetToken,
  });

  Future<UserModel> getCurrentUser();

  Future<UserModel> updateProfile({
    String? name,
    String? currency,
    String? avatarUrl,
  });

  Future<void> deleteAccount();
}
