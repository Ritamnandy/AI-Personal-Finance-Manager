import 'dart:convert';
import 'dart:typed_data';

import 'package:frontend/core/constants/api_endpoints.dart';
import 'package:frontend/core/network/api_exceptions.dart';
import 'package:frontend/core/network/dio_client.dart';
import 'package:frontend/core/network/token_manager.dart';
import 'package:frontend/core/storage/secure_storage.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

typedef AdapterHandler = Future<ResponseBody> Function(RequestOptions options);

class FakeHttpClientAdapter implements HttpClientAdapter {
  FakeHttpClientAdapter(this.handler);

  final AdapterHandler handler;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) => handler(options);

  @override
  void close({bool force = false}) {}
}

ResponseBody jsonBody(Object data, int statusCode) => ResponseBody.fromString(
  jsonEncode(data),
  statusCode,
  headers: {
    Headers.contentTypeHeader: [Headers.jsonContentType],
  },
);

void main() {
  group('DioClient & Token Refresh', () {
    test('attaches Bearer token and parses successful response', () async {
      final storage = InMemoryTokenStorage();
      await storage.saveTokens(
        accessToken: 'access-1',
        refreshToken: 'refresh-1',
      );
      final tokenManager = TokenManager(storage: storage);

      String? capturedAuth;
      final client = DioClient(
        baseUrl: 'https://api.flowza.test',
        tokenManager: tokenManager,
        httpClientAdapter: FakeHttpClientAdapter((options) async {
          capturedAuth = options.headers['Authorization'] as String?;
          return jsonBody({
            'success': true,
            'data': {'ok': true},
          }, 200);
        }),
      );

      final res = await client.get(ApiEndpoints.me);
      expect(capturedAuth, 'Bearer access-1');
      expect((res.data as Map<String, dynamic>)['success'], isTrue);
    });

    test('refreshes token on 401 and retries original request once', () async {
      final storage = InMemoryTokenStorage();
      await storage.saveTokens(
        accessToken: 'expired-access',
        refreshToken: 'valid-refresh',
      );
      final tokenManager = TokenManager(storage: storage);

      var refreshCalls = 0;
      var protectedCalls = 0;

      final client = DioClient(
        baseUrl: 'https://api.flowza.test',
        tokenManager: tokenManager,
        httpClientAdapter: FakeHttpClientAdapter((options) async {
          if (options.path == ApiEndpoints.refresh) {
            refreshCalls++;
            return jsonBody({
              'accessToken': 'new-access',
              'refreshToken': 'new-refresh',
            }, 200);
          }

          protectedCalls++;
          if (options.headers['Authorization'] == 'Bearer expired-access') {
            return jsonBody({'message': 'Token expired'}, 401);
          }
          return jsonBody({
            'success': true,
            'data': {'value': 42},
          }, 200);
        }),
      );

      final res = await client.get(ApiEndpoints.analyticsOverview);
      expect(refreshCalls, 1);
      expect(protectedCalls, 2);
      expect(await storage.getAccessToken(), 'new-access');
      expect(await storage.getRefreshToken(), 'new-refresh');
      expect((res.data as Map)['data']['value'], 42);
    });

    test(
      'deduplicates concurrent 401 refreshes into a single refresh call',
      () async {
        final storage = InMemoryTokenStorage();
        await storage.saveTokens(
          accessToken: 'expired-access',
          refreshToken: 'valid-refresh',
        );
        final tokenManager = TokenManager(storage: storage);

        var refreshCalls = 0;
        final client = DioClient(
          baseUrl: 'https://api.flowza.test',
          tokenManager: tokenManager,
          httpClientAdapter: FakeHttpClientAdapter((options) async {
            if (options.path == ApiEndpoints.refresh) {
              refreshCalls++;
              await Future<void>.delayed(const Duration(milliseconds: 30));
              return jsonBody({
                'accessToken': 'fresh-access',
                'refreshToken': 'fresh-refresh',
              }, 200);
            }

            if (options.headers['Authorization'] == 'Bearer expired-access') {
              return jsonBody({'message': 'Unauthorized'}, 401);
            }
            return jsonBody({'ok': true}, 200);
          }),
        );

        final results = await Future.wait([
          client.get('/api/v1/transactions'),
          client.get('/api/v1/budgets'),
          client.get('/api/v1/categories'),
        ]);

        expect(results.length, 3);
        expect(refreshCalls, 1);
        expect(await storage.getAccessToken(), 'fresh-access');
      },
    );

    test('expires session when refresh token is rejected with 401', () async {
      final storage = InMemoryTokenStorage();
      await storage.saveTokens(
        accessToken: 'expired-access',
        refreshToken: 'revoked-refresh',
      );

      var sessionExpiredCalled = false;
      final tokenManager = TokenManager(
        storage: storage,
        onSessionExpired: () => sessionExpiredCalled = true,
      );

      final client = DioClient(
        baseUrl: 'https://api.flowza.test',
        tokenManager: tokenManager,
        httpClientAdapter: FakeHttpClientAdapter((options) async {
          return jsonBody({'message': 'Unauthorized'}, 401);
        }),
      );

      await expectLater(
        client.get(ApiEndpoints.me),
        throwsA(isA<UnauthorizedException>()),
      );
      expect(sessionExpiredCalled, isTrue);
      expect(await storage.getAccessToken(), isNull);
      expect(await storage.getRefreshToken(), isNull);
    });

    test('maps HTTP status codes to structured ApiExceptions', () {
      expect(
        ApiExceptionMapper.fromStatusCode(400, {'message': 'Bad input'}),
        isA<BadRequestException>(),
      );
      expect(
        ApiExceptionMapper.fromStatusCode(403, null),
        isA<ForbiddenException>(),
      );
      expect(
        ApiExceptionMapper.fromStatusCode(404, null),
        isA<NotFoundException>(),
      );
      expect(
        ApiExceptionMapper.fromStatusCode(409, null),
        isA<ConflictException>(),
      );
      expect(
        ApiExceptionMapper.fromStatusCode(422, {'message': 'Invalid'}),
        isA<ValidationException>(),
      );
      expect(
        ApiExceptionMapper.fromStatusCode(429, null),
        isA<RateLimitException>(),
      );
      expect(
        ApiExceptionMapper.fromStatusCode(500, null),
        isA<ServerException>(),
      );
    });
  });
}
