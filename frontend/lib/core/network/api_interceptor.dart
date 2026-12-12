import 'package:dio/dio.dart';

import '../constants/api_endpoints.dart';
import 'token_manager.dart';

/// Attaches Bearer tokens to outgoing requests and handles 401 token refresh
/// with single-flight queueing and infinite-loop protection.
class ApiAuthInterceptor extends Interceptor {
  ApiAuthInterceptor({
    required this.dio,
    required this.refreshDio,
    required this.tokenManager,
  });

  static const _retriedKey = '_flowza_retried';

  final Dio dio;
  final Dio refreshDio;
  final TokenManager tokenManager;

  static const _publicAuthPaths = <String>{
    ApiEndpoints.login,
    ApiEndpoints.register,
    ApiEndpoints.verifyEmail,
    ApiEndpoints.resendOtp,
    ApiEndpoints.googleAuth,
    ApiEndpoints.refresh,
    ApiEndpoints.forgotPassword,
    ApiEndpoints.resetPassword,
  };

  @override
  Future<void> onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    if (!_publicAuthPaths.contains(options.path)) {
      final token = await tokenManager.getAccessToken();
      if (token != null && token.isNotEmpty) {
        options.headers['Authorization'] = 'Bearer $token';
      }
    }
    handler.next(options);
  }

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    final statusCode = err.response?.statusCode;
    final requestOptions = err.requestOptions;
    final alreadyRetried = requestOptions.extra[_retriedKey] == true;

    // Never refresh on refresh endpoint itself, public auth endpoints, or retried requests.
    if (statusCode != 401 ||
        alreadyRetried ||
        _publicAuthPaths.contains(requestOptions.path)) {
      handler.next(err);
      return;
    }

    try {
      final newToken = await tokenManager.refreshAccessToken(refreshDio);
      if (newToken == null || newToken.isEmpty) {
        handler.next(err);
        return;
      }

      // Retry the original request once with the refreshed token.
      final retryOptions = requestOptions.copyWith(
        headers: {
          ...requestOptions.headers,
          'Authorization': 'Bearer $newToken',
        },
        extra: {...requestOptions.extra, _retriedKey: true},
      );

      final response = await dio.fetch<dynamic>(retryOptions);
      handler.resolve(response);
    } on DioException catch (retryErr) {
      handler.next(retryErr);
    } catch (_) {
      handler.next(err);
    }
  }
}
