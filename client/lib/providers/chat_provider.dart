import 'package:material_ui/material_ui.dart';

import '../core/network/api_exceptions.dart';
import '../data/models/ai_chat_models.dart';
import '../domain/repositories/ai_repository.dart';

class ChatProvider extends ChangeNotifier {
  ChatProvider({required this._repository, this.onFinancialMutation});

  final AiRepository _repository;
  final Future<void> Function()? onFinancialMutation;

  final List<AiMessageModel> _messages = [];
  List<AiConversationModel> _conversations = [];
  String? _activeConversationId;
  bool _isSending = false;
  String? _toolStatus;
  bool _isLoadingHistory = false;
  String? _error;

  List<AiMessageModel> get messages => List.unmodifiable(_messages);
  List<AiConversationModel> get conversations =>
      List.unmodifiable(_conversations);
  String? get activeConversationId => _activeConversationId;
  bool get isSending => _isSending;
  String? get toolStatus => _toolStatus;
  bool get isLoadingHistory => _isLoadingHistory;
  String? get error => _error;

  Future<void> loadConversations() async {
    _isLoadingHistory = true;
    _error = null;
    notifyListeners();
    try {
      _conversations = await _repository.getConversations();
    } on ApiException catch (e) {
      _error = e.message;
    } finally {
      _isLoadingHistory = false;
      notifyListeners();
    }
  }

  Future<void> openConversation(String conversationId) async {
    _activeConversationId = conversationId;
    _toolStatus = null;
    _isLoadingHistory = true;
    _error = null;
    notifyListeners();
    try {
      final history = await _repository.getMessages(conversationId);
      _messages
        ..clear()
        ..addAll(history);
    } on ApiException catch (e) {
      _error = e.message;
    } finally {
      _isLoadingHistory = false;
      notifyListeners();
    }
  }

  void startNewConversation() {
    _activeConversationId = null;
    _messages.clear();
    _toolStatus = null;
    _error = null;
    notifyListeners();
  }

  Future<void> sendMessage(String text) async {
    final trimmed = text.trim();
    if (trimmed.isEmpty || _isSending) return;

    final userMessage = AiMessageModel(
      id: 'local-${DateTime.now().microsecondsSinceEpoch}',
      role: AiMessageRole.user,
      content: trimmed,
      responseType: AiResponseType.text,
      createdAt: DateTime.now(),
    );

    _messages.add(userMessage);
    _isSending = true;
    _toolStatus = null;
    _error = null;
    notifyListeners();

    try {
      final reply = await _repository.sendMessage(
        message: trimmed,
        conversationId: _activeConversationId,
        onProgress: (status) {
          _toolStatus = status;
          notifyListeners();
        },
      );
      if (reply.conversationId.isNotEmpty) {
        _activeConversationId = reply.conversationId;
      }
      _messages.add(reply.message);

      if (reply.message.hasFinancialMutation) {
        await onFinancialMutation?.call();
      }
    } on ApiException catch (e) {
      _error = e.message;
      _messages.add(
        AiMessageModel(
          id: 'err-${DateTime.now().microsecondsSinceEpoch}',
          role: AiMessageRole.assistant,
          content: e.message,
          responseType: AiResponseType.text,
          createdAt: DateTime.now(),
          isError: true,
        ),
      );
    } catch (_) {
      const fallback =
          'Unable to reach FinPilot AI right now. Please try again.';
      _error = fallback;
      _messages.add(
        AiMessageModel(
          id: 'err-${DateTime.now().microsecondsSinceEpoch}',
          role: AiMessageRole.assistant,
          content: fallback,
          responseType: AiResponseType.text,
          createdAt: DateTime.now(),
          isError: true,
        ),
      );
    } finally {
      _isSending = false;
      _toolStatus = null;
      notifyListeners();
    }
  }

  Future<void> deleteConversation(String id) async {
    try {
      await _repository.deleteConversation(id);
      _conversations = _conversations.where((c) => c.id != id).toList();
      if (_activeConversationId == id) {
        startNewConversation();
      } else {
        notifyListeners();
      }
    } on ApiException catch (e) {
      _error = e.message;
      notifyListeners();
    }
  }
}
