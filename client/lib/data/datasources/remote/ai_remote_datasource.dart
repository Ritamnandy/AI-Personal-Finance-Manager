import '../../../core/constants/api_endpoints.dart';
import '../../../core/network/api_response.dart';
import '../../../core/network/dio_client.dart';
import '../../models/ai_chat_models.dart';

class AiRemoteDataSource {
  const AiRemoteDataSource(this._client);

  final DioClient _client;

  Future<AiChatReply> sendMessage({
    required String message,
    String? conversationId,
  }) async {
    final res = await _client.post(
      ApiEndpoints.aiChat,
      data: {
        'message': message,
        if (conversationId != null && conversationId.isNotEmpty)
          'conversationId': conversationId,
      },
    );
    return ApiResponse.parse(
      res.data,
      (json) => AiChatReply.fromJson(json as Map<String, dynamic>),
    ).data;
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
