import '../../data/models/user_model.dart';

abstract interface class AuthRepository {
  Future<String> register({
    required String fullName,
    required String email,
    required String password,
  });

  Future<AuthSessionResult> verifyEmail({
    required String email,
    required String otp,
  });

  Future<String> resendOtp({required String email});

  Future<AuthSessionResult> login({
    required String email,
    required String password,
  });

  Future<AuthSessionResult> googleSignIn({required String idToken});

  Future<void> logout();

  Future<String?> forgotPassword(String email);

  Future<void> resetPassword({
    required String token,
    required String otp,
    required String password,
  });

  Future<UserModel> getCurrentUser();

  Future<UserModel> updateProfile({
    String? name,
    String? currency,
    String? avatarUrl,
  });

  Future<UserModel> uploadProfileImage(String filePath);

  Future<void> deleteAccount();
}
