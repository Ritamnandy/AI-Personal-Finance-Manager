enum AiMessageRole {
  user,
  assistant;

  static AiMessageRole fromString(String? value) =>
      value?.toUpperCase() == 'USER'
      ? AiMessageRole.user
      : AiMessageRole.assistant;
}

enum AiResponseType {
  text,
  transactionConfirmation,
  expenseSummary,
  budgetProgress,
  categoryBreakdown,
  monthlyReport,
  recommendation;

  static AiResponseType fromString(String? value) =>
      switch (value?.toUpperCase()) {
        'TRANSACTION_CONFIRMATION' => AiResponseType.transactionConfirmation,
        'EXPENSE_SUMMARY' => AiResponseType.expenseSummary,
        'BUDGET_PROGRESS' => AiResponseType.budgetProgress,
        'CATEGORY_BREAKDOWN' => AiResponseType.categoryBreakdown,
        'MONTHLY_REPORT' => AiResponseType.monthlyReport,
        'RECOMMENDATION' => AiResponseType.recommendation,
        _ => AiResponseType.text,
      };
}

class AiMessageModel {
  const AiMessageModel({
    required this.id,
    required this.role,
    required this.content,
    required this.responseType,
    required this.createdAt,
    this.metadata = const {},
    this.isError = false,
  });

  final String id;
  final AiMessageRole role;
  final String content;
  final AiResponseType responseType;
  final DateTime createdAt;
  final Map<String, dynamic> metadata;
  final bool isError;

  bool get isUser => role == AiMessageRole.user;

  /// Indicates whether the backend confirmed a financial mutation (e.g., created transaction/budget).
  bool get hasFinancialMutation =>
      metadata['transactionId'] != null ||
      metadata['budgetId'] != null ||
      metadata['mutated'] == true;

  factory AiMessageModel.fromJson(Map<String, dynamic> json) => AiMessageModel(
    id: (json['id'] ?? DateTime.now().millisecondsSinceEpoch.toString())
        .toString(),
    role: AiMessageRole.fromString(json['role']?.toString()),
    content: (json['content'] ?? '').toString(),
    responseType: AiResponseType.fromString(json['responseType']?.toString()),
    createdAt:
        DateTime.tryParse((json['createdAt'] ?? '').toString()) ??
        DateTime.now(),
    metadata: json['metadata'] is Map<String, dynamic>
        ? json['metadata'] as Map<String, dynamic>
        : const {},
  );
}

class AiChatReply {
  const AiChatReply({required this.conversationId, required this.message});

  final String conversationId;
  final AiMessageModel message;

  factory AiChatReply.fromJson(Map<String, dynamic> json) {
    final msgJson = json['message'] is Map<String, dynamic>
        ? json['message'] as Map<String, dynamic>
        : json;
    return AiChatReply(
      conversationId: (json['conversationId'] ?? '').toString(),
      message: AiMessageModel.fromJson(msgJson),
    );
  }
}

class AiConversationModel {
  const AiConversationModel({
    required this.id,
    required this.title,
    required this.updatedAt,
    this.lastMessage,
  });

  final String id;
  final String title;
  final DateTime updatedAt;
  final String? lastMessage;

  factory AiConversationModel.fromJson(Map<String, dynamic> json) =>
      AiConversationModel(
        id: (json['id'] ?? '').toString(),
        title: (json['title'] ?? 'Finance Chat').toString(),
        updatedAt:
            DateTime.tryParse(
              (json['updatedAt'] ?? json['createdAt'] ?? '').toString(),
            ) ??
            DateTime.now(),
        lastMessage: json['lastMessage'] as String?,
      );
}
