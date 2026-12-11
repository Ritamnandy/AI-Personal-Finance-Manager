import '../../domain/repositories/ai_repository.dart';
import '../datasources/remote/ai_remote_datasource.dart';
import '../models/ai_chat_models.dart';

class AiRepositoryImpl implements AiRepository {
  const AiRepositoryImpl(this.remote);

  final AiRemoteDataSource remote;

  @override
  Future<AiChatReply> sendMessage({
    required String message,
    String? conversationId,
    void Function(String status)? onProgress,
  }) => remote.sendMessage(
    message: message,
    conversationId: conversationId,
    onProgress: onProgress,
  );

  @override
  Future<List<AiConversationModel>> getConversations() =>
      remote.getConversations();

  @override
  Future<List<AiMessageModel>> getMessages(String conversationId) =>
      remote.getMessages(conversationId);

  @override
  Future<void> deleteConversation(String conversationId) =>
      remote.deleteConversation(conversationId);
}
