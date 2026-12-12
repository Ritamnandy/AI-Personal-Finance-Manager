import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';

import '../constants/app_constants.dart';
import 'api_exceptions.dart';
import 'api_error_logger.dart';
import 'api_interceptor.dart';
import 'token_manager.dart';

/// Centralized, injectable Dio HTTP client with timeouts, auth interceptors,
/// and structured error mapping.
class DioClient {
  DioClient({
    required String baseUrl,
    required this.tokenManager,
    HttpClientAdapter? httpClientAdapter,
    bool enableLogging = false,
  }) {
    final options = BaseOptions(
      baseUrl: baseUrl,
      connectTimeout: AppConstants.connectTimeout,
      receiveTimeout: AppConstants.receiveTimeout,
      sendTimeout: AppConstants.sendTimeout,
      headers: const {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    );

    dio = Dio(options);
    _refreshDio = Dio(options);

    if (httpClientAdapter != null) {
      dio.httpClientAdapter = httpClientAdapter;
      _refreshDio.httpClientAdapter = httpClientAdapter;
    }

    dio.interceptors.add(
      ApiAuthInterceptor(
        dio: dio,
        refreshDio: _refreshDio,
        tokenManager: tokenManager,
      ),
    );

    // Avoid logging successful payloads: they can contain financial or
    // personally identifying data. Failures are logged in _execute instead.
    _logErrors = enableLogging && !kReleaseMode;
  }

  late final Dio dio;
  late final Dio _refreshDio;
  final TokenManager tokenManager;
  late final bool _logErrors;

  Future<Response<dynamic>> get(
    String path, {
    Map<String, dynamic>? queryParameters,
    CancelToken? cancelToken,
  }) => _execute(
    () => dio.get<dynamic>(
      path,
      queryParameters: queryParameters,
      cancelToken: cancelToken,
    ),
    method: 'GET',
    path: path,
  );

  Future<Response<dynamic>> post(
    String path, {
    Object? data,
    Map<String, dynamic>? queryParameters,
    CancelToken? cancelToken,
  }) => _execute(
    () => dio.post<dynamic>(
      path,
      data: data,
      queryParameters: queryParameters,
      cancelToken: cancelToken,
    ),
    method: 'POST',
    path: path,
  );

  Future<Response<ResponseBody>> postStream(
    String path, {
    Object? data,
    CancelToken? cancelToken,
  }) async {
    try {
      return await dio.post<ResponseBody>(
        path,
        data: data,
        cancelToken: cancelToken,
        options: Options(
          responseType: ResponseType.stream,
          headers: const {'Accept': 'text/event-stream'},
        ),
      );
    } on DioException catch (e, stackTrace) {
      final mapped = ApiExceptionMapper.fromDio(e);
      if (_logErrors) {
        ApiErrorLogger.log(
          mapped,
          method: e.requestOptions.method,
          path: e.requestOptions.uri.path,
          statusCode: e.response?.statusCode,
          stackTrace: stackTrace,
        );
      }
      throw mapped;
    } on ApiException {
      rethrow;
    } catch (error, stackTrace) {
      if (_logErrors) {
        ApiErrorLogger.log(
          error,
          method: 'POST',
          path: path,
          stackTrace: stackTrace,
        );
      }
      throw const ParseException();
    }
  }

  Future<Response<dynamic>> patch(
    String path, {
    Object? data,
    Map<String, dynamic>? queryParameters,
    CancelToken? cancelToken,
  }) => _execute(
    () => dio.patch<dynamic>(
      path,
      data: data,
      queryParameters: queryParameters,
      cancelToken: cancelToken,
    ),
    method: 'PATCH',
    path: path,
  );

  Future<Response<dynamic>> put(
    String path, {
    Object? data,
    Map<String, dynamic>? queryParameters,
    CancelToken? cancelToken,
  }) => _execute(
    () => dio.put<dynamic>(
      path,
      data: data,
      queryParameters: queryParameters,
      cancelToken: cancelToken,
    ),
    method: 'PUT',
    path: path,
  );

  Future<Response<dynamic>> delete(
    String path, {
    Object? data,
    Map<String, dynamic>? queryParameters,
    CancelToken? cancelToken,
  }) => _execute(
    () => dio.delete<dynamic>(
      path,
      data: data,
      queryParameters: queryParameters,
      cancelToken: cancelToken,
    ),
    method: 'DELETE',
    path: path,
  );

  Future<Response<dynamic>> _execute(
    Future<Response<dynamic>> Function() call, {
    required String method,
    required String path,
  }) async {
    try {
      return await call();
    } on DioException catch (e, stackTrace) {
      final mapped = ApiExceptionMapper.fromDio(e);
      if (_logErrors) {
        ApiErrorLogger.log(
          mapped,
          method: e.requestOptions.method,
          path: e.requestOptions.uri.path,
          statusCode: e.response?.statusCode,
          stackTrace: stackTrace,
        );
      }
      throw mapped;
    } on ApiException {
      rethrow;
    } catch (error, stackTrace) {
      if (_logErrors) {
        ApiErrorLogger.log(
          error,
          method: method,
          path: path,
          stackTrace: stackTrace,
        );
      }
      throw const ParseException();
    }
  }
}
