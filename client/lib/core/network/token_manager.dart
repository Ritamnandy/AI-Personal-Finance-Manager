import 'dart:async';

import 'package:dio/dio.dart';

import '../constants/api_endpoints.dart';
import '../storage/secure_storage.dart';
import 'api_error_logger.dart';
import 'api_exceptions.dart';

/// Parsed access + refresh token pair from backend authentication responses.
class TokenPair {
  const TokenPair({required this.accessToken, required this.refreshToken});

  final String accessToken;
  final String refreshToken;

  /// Configurable parser supporting `{accessToken, refreshToken}`,
  /// `{data: {accessToken, refreshToken}}`, or snake_case equivalents.
  factory TokenPair.fromDynamic(dynamic raw) {
    if (raw is! Map<String, dynamic>) {
      throw const ParseException();
    }
    final container = raw['tokens'] is Map<String, dynamic>
        ? raw['tokens'] as Map<String, dynamic>
        : (raw['data'] is Map<String, dynamic>
              ? raw['data'] as Map<String, dynamic>
              : raw);

    final access =
        (container['accessToken'] ?? container['access_token']) as String?;
    final refresh =
        (container['refreshToken'] ?? container['refresh_token']) as String?;

    if (access == null ||
        access.isEmpty ||
        refresh == null ||
        refresh.isEmpty) {
      throw const ParseException();
    }

    return TokenPair(accessToken: access, refreshToken: refresh);
  }
}

typedef RefreshTokenExecutor = Future<TokenPair> Function(String refreshToken);
typedef SessionExpiredCallback = FutureOr<void> Function();

/// Manages token persistence and single-flight concurrent token refreshing.
class TokenManager {
  TokenManager({required this.storage, this.onSessionExpired});

  final SecureTokenStorage storage;
  SessionExpiredCallback? onSessionExpired;

  Completer<String?>? _activeRefresh;

  Future<String?> getAccessToken() => storage.getAccessToken();
  Future<String?> getRefreshToken() => storage.getRefreshToken();

  Future<void> saveTokens(TokenPair pair) => storage.saveTokens(
    accessToken: pair.accessToken,
    refreshToken: pair.refreshToken,
  );

  Future<void> clearTokens() => storage.clearTokens();

  Future<bool> hasTokens() async {
    final access = await storage.getAccessToken();
    final refresh = await storage.getRefreshToken();
    return (access != null && access.isNotEmpty) ||
        (refresh != null && refresh.isNotEmpty);
  }

  /// Refreshes the access token using the stored refresh token.
  /// Concurrent callers share the same in-flight refresh operation.
  /// Returns the new access token, or `null` if refresh failed due to auth/missing token.
  Future<String?> refreshAccessToken(Dio refreshDio) async {
    if (_activeRefresh != null) {
      return _activeRefresh!.future;
    }

    final completer = Completer<String?>();
    _activeRefresh = completer;

    try {
      final refreshToken = await storage.getRefreshToken();
      if (refreshToken == null || refreshToken.isEmpty) {
        await _expireSession();
        completer.complete(null);
        return null;
      }

      final response = await refreshDio.post<dynamic>(
        ApiEndpoints.refresh,
        data: {'refreshToken': refreshToken},
      );

      final pair = TokenPair.fromDynamic(response.data);
      await saveTokens(pair);
      completer.complete(pair.accessToken);
      return pair.accessToken;
    } on DioException catch (e) {
      final mapped = ApiExceptionMapper.fromDio(e);
      ApiErrorLogger.log(
        mapped,
        method: 'POST',
        path: ApiEndpoints.refresh,
        statusCode: e.response?.statusCode,
      );
      if (mapped is UnauthorizedException ||
          mapped is ForbiddenException ||
          mapped is BadRequestException) {
        await _expireSession();
        completer.complete(null);
        return null;
      }
      // Network/timeout failure: do not clear tokens, propagate error.
      completer.completeError(mapped);
      rethrow;
    } catch (e, stackTrace) {
      ApiErrorLogger.log(
        e,
        method: 'POST',
        path: ApiEndpoints.refresh,
        stackTrace: stackTrace,
      );
      await _expireSession();
      completer.complete(null);
      return null;
    } finally {
      _activeRefresh = null;
    }
  }

  Future<void> _expireSession() async {
    await storage.clearTokens();
    await onSessionExpired?.call();
  }
}
