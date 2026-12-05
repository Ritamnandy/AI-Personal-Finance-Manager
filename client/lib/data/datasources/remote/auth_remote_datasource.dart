import '../../../core/constants/api_endpoints.dart';
import '../../../core/network/api_response.dart';
import '../../../core/network/dio_client.dart';
import '../../models/user_model.dart';

class AuthRemoteDataSource {
  const AuthRemoteDataSource(this._client);

  final DioClient _client;

  Future<AuthSessionResult> register({
    required String name,
    required String email,
    required String password,
  }) async {
    final res = await _client.post(
      ApiEndpoints.register,
      data: {'name': name, 'email': email, 'password': password},
    );
    return ApiResponse.parse(
      res.data,
      (json) => AuthSessionResult.fromJson(json as Map<String, dynamic>),
    ).data;
  }

  Future<AuthSessionResult> login({
    required String email,
    required String password,
  }) async {
    final res = await _client.post(
      ApiEndpoints.login,
      data: {'email': email, 'password': password},
    );
    return ApiResponse.parse(
      res.data,
      (json) => AuthSessionResult.fromJson(json as Map<String, dynamic>),
    ).data;
  }

  Future<AuthSessionResult> googleSignIn({
    required String idToken,
    String? accessToken,
  }) async {
    final res = await _client.post(
      ApiEndpoints.googleAuth,
      data: {'idToken': idToken, 'accessToken': ?accessToken},
    );
    return ApiResponse.parse(
      res.data,
      (json) => AuthSessionResult.fromJson(json as Map<String, dynamic>),
    ).data;
  }

  Future<void> logout(String? refreshToken) async {
    await _client.post(
      ApiEndpoints.logout,
      data: {'refreshToken': ?refreshToken},
    );
  }

  Future<void> forgotPassword(String email) async {
    await _client.post(ApiEndpoints.forgotPassword, data: {'email': email});
  }

  Future<String?> verifyOtp({
    required String email,
    required String otp,
  }) async {
    final res = await _client.post(
      ApiEndpoints.verifyOtp,
      data: {'email': email, 'otp': otp},
    );
    if (res.data is Map<String, dynamic>) {
      final map = res.data as Map<String, dynamic>;
      final data = map['data'] is Map<String, dynamic>
          ? map['data'] as Map<String, dynamic>
          : map;
      return data['resetToken'] as String?;
    }
    return null;
  }

  Future<void> resetPassword({
    required String email,
    required String newPassword,
    String? otp,
    String? resetToken,
  }) async {
    await _client.post(
      ApiEndpoints.resetPassword,
      data: {
        'email': email,
        'newPassword': newPassword,
        'otp': ?otp,
        'resetToken': ?resetToken,
      },
    );
  }

  Future<UserModel> getCurrentUser() async {
    final res = await _client.get(ApiEndpoints.me);
    return ApiResponse.parse(res.data, (json) {
      final map = json as Map<String, dynamic>;
      final userJson = map['user'] is Map<String, dynamic>
          ? map['user'] as Map<String, dynamic>
          : map;
      return UserModel.fromJson(userJson);
    }).data;
  }
}
