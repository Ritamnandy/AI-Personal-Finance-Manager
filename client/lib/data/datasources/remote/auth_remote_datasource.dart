import '../../../core/constants/api_endpoints.dart';
import '../../../core/network/api_response.dart';
import '../../../core/network/dio_client.dart';
import '../../models/user_model.dart';

class AuthRemoteDataSource {
  const AuthRemoteDataSource(this._client);

  final DioClient _client;

  Future<String> register({
    required String fullName,
    required String email,
    required String password,
  }) async {
    final res = await _client.post(
      ApiEndpoints.register,
      data: {'fullName': fullName, 'email': email, 'password': password},
    );
    if (res.data is Map<String, dynamic>) {
      return (res.data as Map<String, dynamic>)['message'] as String? ??
          'OTP sent successfully, please verify your email.';
    }
    return 'OTP sent successfully, please verify your email.';
  }

  Future<AuthSessionResult> verifyEmail({
    required String email,
    required String otp,
  }) async {
    final res = await _client.post(
      ApiEndpoints.verifyEmail,
      data: {'email': email, 'otp': otp},
    );
    return ApiResponse.parse(
      res.data,
      (json) => AuthSessionResult.fromJson(json as Map<String, dynamic>),
    ).data;
  }

  Future<String> resendOtp({required String email}) async {
    final res = await _client.post(
      ApiEndpoints.resendOtp,
      data: {'email': email},
    );
    if (res.data is Map<String, dynamic>) {
      return (res.data as Map<String, dynamic>)['message'] as String? ??
          'OTP resent successfully.';
    }
    return 'OTP resent successfully.';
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

  Future<AuthSessionResult> googleSignIn({required String idToken}) async {
    final res = await _client.post(
      ApiEndpoints.googleAuth,
      data: {'idToken': idToken},
    );
    return ApiResponse.parse(
      res.data,
      (json) => AuthSessionResult.fromJson(json as Map<String, dynamic>),
    ).data;
  }

  Future<void> logout() async {
    await _client.delete(ApiEndpoints.logout);
  }

  Future<String?> forgotPassword(String email) async {
    final res = await _client.post(
      ApiEndpoints.forgotPassword,
      data: {'email': email},
    );
    if (res.data is Map<String, dynamic>) {
      final map = res.data as Map<String, dynamic>;
      final data = map['data'] is Map<String, dynamic>
          ? map['data'] as Map<String, dynamic>
          : map;
      return data['token'] as String?;
    }
    return null;
  }

  Future<void> resetPassword({
    required String token,
    required String otp,
    required String password,
  }) async {
    await _client.post(
      ApiEndpoints.resetPassword,
      data: {'token': token, 'otp': otp, 'password': password},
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
