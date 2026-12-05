import '../../data/models/ai_chat_models.dart';

abstract interface class AiRepository {
  Future<AiChatReply> sendMessage({
    required String message,
    String? conversationId,
  });

  Future<List<AiConversationModel>> getConversations();

  Future<List<AiMessageModel>> getMessages(String conversationId);

  Future<void> deleteConversation(String conversationId);
}
