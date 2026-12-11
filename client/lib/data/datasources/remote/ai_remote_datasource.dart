import 'dart:convert';

import '../../../core/constants/api_endpoints.dart';
import '../../../core/network/api_exceptions.dart';
import '../../../core/network/api_error_logger.dart';
import '../../../core/network/api_response.dart';
import '../../../core/network/dio_client.dart';
import '../../../core/network/sse_parser.dart';
import '../../models/ai_chat_models.dart';

class AiRemoteDataSource {
  const AiRemoteDataSource(this._client);

  final DioClient _client;

  Future<AiChatReply> sendMessage({
    required String message,
    String? conversationId,
    void Function(String status)? onProgress,
  }) async {
    final res = await _client.postStream(
      ApiEndpoints.aiChatStream,
      data: {
        'message': message,
        if (conversationId != null && conversationId.isNotEmpty)
          'conversationId': conversationId,
      },
    );
    final body = res.data;
    if (body == null) throw const ParseException();

    try {
      await for (final event in parseSseEvents(body.stream)) {
        if (event.event == 'status') {
          final payload = jsonDecode(event.data);
          if (payload is Map<String, dynamic> && payload['message'] is String) {
            onProgress?.call(payload['message'] as String);
          }
        } else if (event.event == 'complete') {
          final payload = jsonDecode(event.data);
          return ApiResponse.parse(
            payload,
            (json) => AiChatReply.fromJson(json as Map<String, dynamic>),
          ).data;
        } else if (event.event == 'error') {
          final payload = jsonDecode(event.data);
          final map = payload is Map<String, dynamic>
              ? payload
              : const <String, dynamic>{};
          final exception = ApiExceptionMapper.fromStatusCode(
            map['statusCode'] as int?,
            map,
          );
          ApiErrorLogger.log(
            exception,
            method: 'POST',
            path: ApiEndpoints.aiChatStream,
            statusCode: map['statusCode'] as int?,
          );
          throw exception;
        }
      }
      throw const ParseException();
    } on ApiException {
      rethrow;
    } catch (error, stackTrace) {
      ApiErrorLogger.log(
        error,
        method: 'POST',
        path: ApiEndpoints.aiChatStream,
        stackTrace: stackTrace,
      );
      throw const ParseException();
    }
  }

  Future<List<AiConversationModel>> getConversations() async {
    final res = await _client.get(ApiEndpoints.aiConversations);
    return ApiResponse.parse(
      res.data,
      (json) => PaginatedResponse.fromJson(
        json,
        AiConversationModel.fromJson,
        itemsKey: 'conversations',
      ).items,
    ).data;
  }

  Future<List<AiMessageModel>> getMessages(String conversationId) async {
    final res = await _client.get(
      ApiEndpoints.aiConversationMessages(conversationId),
    );
    return ApiResponse.parse(
      res.data,
      (json) => PaginatedResponse.fromJson(
        json,
        AiMessageModel.fromJson,
        itemsKey: 'messages',
      ).items,
    ).data;
  }

  Future<void> deleteConversation(String conversationId) async {
    await _client.delete(ApiEndpoints.aiConversationById(conversationId));
  }
}
