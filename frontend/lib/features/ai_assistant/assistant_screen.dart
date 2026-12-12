import 'dart:async';

import 'package:flutter_animate/flutter_animate.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/app_radius.dart';
import '../../core/utils/currency_formatter.dart';
import '../../data/models/ai_chat_models.dart';
import '../../providers/chat_provider.dart';
import '../../providers/finance_provider.dart';
import '../../shared/widgets/skeuo_card.dart';
import 'widgets/ai_rich_cards.dart';

class AssistantScreen extends StatefulWidget {
  const AssistantScreen({super.key});

  @override
  State<AssistantScreen> createState() => _AssistantScreenState();
}

class _AssistantScreenState extends State<AssistantScreen> {
  final TextEditingController _inputController = TextEditingController();
  final ScrollController _scrollController = ScrollController();

  Timer? _placeholderTimer;
  int _placeholderIndex = 0;

  static const _placeholders = [
    'How much did I spend this month?',
    'Add a new expense...',
    'How much did I earn today?',
    'Show my food expenses...',
    "What's my remaining budget?",
    'Analyze my monthly spending...',
    'How much did I save this month?',
    'Create a monthly budget...',
    'Show my biggest expenses...',
    'Generate my monthly financial report...',
  ];

  static const _quickSuggestions = [
    'How much did I spend this month?',
    'Add ₹5,000 income.',
    'Show my food expenses.',
    'Create monthly budget.',
    'Generate monthly report.',
  ];

  @override
  void initState() {
    super.initState();
    _placeholderTimer = Timer.periodic(const Duration(seconds: 2), (_) {
      if (!mounted) return;
      setState(() {
        _placeholderIndex = (_placeholderIndex + 1) % _placeholders.length;
      });
    });
  }

  @override
  void dispose() {
    _placeholderTimer?.cancel();
    _inputController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  Future<void> _send([String? overrideText]) async {
    final text = (overrideText ?? _inputController.text).trim();
    if (text.isEmpty) return;
    if (overrideText == null) _inputController.clear();
    await context.read<ChatProvider>().sendMessage(text);
    _scrollToBottom();
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 280),
          curve: Curves.easeOut,
        );
      }
    });
  }

  void _openHistorySheet(ChatProvider chat) {
    chat.loadConversations();
    showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      builder: (ctx) => Consumer<ChatProvider>(
        builder: (_, provider, _) => Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Conversations',
                    style: Theme.of(ctx).textTheme.titleLarge,
                  ),
                  TextButton.icon(
                    onPressed: () {
                      provider.startNewConversation();
                      Navigator.of(ctx).pop();
                    },
                    icon: const Icon(Icons.add_rounded),
                    label: const Text('New Chat'),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              if (provider.isLoadingHistory)
                const Center(child: CircularProgressIndicator())
              else if (provider.conversations.isEmpty)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 20),
                  child: Text(
                    'No saved conversations yet.',
                    style: Theme.of(ctx).textTheme.bodyMedium,
                  ),
                )
              else
                Flexible(
                  child: ListView.builder(
                    shrinkWrap: true,
                    itemCount: provider.conversations.length,
                    itemBuilder: (_, index) {
                      final conv = provider.conversations[index];
                      return ListTile(
                        leading: const Icon(
                          Icons.chat_bubble_outline_rounded,
                          color: AppColors.primary,
                        ),
                        title: Text(conv.title),
                        subtitle: conv.lastMessage != null
                            ? Text(
                                conv.lastMessage!,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              )
                            : null,
                        trailing: IconButton(
                          icon: const Icon(Icons.delete_outline_rounded),
                          onPressed: () => provider.deleteConversation(conv.id),
                        ),
                        onTap: () {
                          provider.openConversation(conv.id);
                          Navigator.of(ctx).pop();
                        },
                      );
                    },
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final chat = context.watch<ChatProvider>();
    final finance = context.watch<FinanceProvider>();

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            Container(
              width: 34,
              height: 34,
              decoration: BoxDecoration(
                gradient: AppColors.aiGradient,
                borderRadius: BorderRadius.circular(11),
              ),
              child: const Icon(
                Icons.auto_awesome_rounded,
                color: Colors.white,
                size: 18,
              ),
            ),
            const SizedBox(width: 10),
            const Text('FinPilot AI'),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Conversation history',
            onPressed: () => _openHistorySheet(chat),
            icon: const Icon(Icons.history_rounded),
          ),
          IconButton(
            tooltip: 'New chat',
            onPressed: chat.startNewConversation,
            icon: const Icon(Icons.add_comment_outlined),
          ),
        ],
      ),
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: chat.messages.isEmpty
                  ? _WelcomeView(
                      finance: finance,
                      suggestions: _quickSuggestions,
                      onSuggestionTap: _send,
                    )
                  : ListView.builder(
                      controller: _scrollController,
                      padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
                      itemCount:
                          chat.messages.length + (chat.isSending ? 1 : 0),
                      itemBuilder: (_, index) {
                        if (index >= chat.messages.length) {
                          return _TypingIndicatorBubble(
                            message:
                                chat.toolStatus ?? 'FinPilot AI is thinking...',
                          );
                        }
                        final msg = chat.messages[index];
                        return _ChatMessageBubble(message: msg)
                            .animate()
                            .fadeIn(duration: 240.ms)
                            .slideY(begin: 0.06, end: 0);
                      },
                    ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 88),
              child: _AnimatedChatComposer(
                controller: _inputController,
                placeholder: _placeholders[_placeholderIndex],
                isSending: chat.isSending,
                onSend: () => _send(),
                onMicTap: () {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text(
                        'Voice input is ready for speech-to-text integration.',
                      ),
                    ),
                  );
                },
                onAttachTap: () {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text(
                        'Receipt attachment can be linked to OCR upload.',
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _WelcomeView extends StatelessWidget {
  const _WelcomeView({
    required this.finance,
    required this.suggestions,
    required this.onSuggestionTap,
  });

  final FinanceProvider finance;
  final List<String> suggestions;
  final void Function(String) onSuggestionTap;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        children: [
          const SizedBox(height: 10),
          Container(
                width: 78,
                height: 78,
                decoration: BoxDecoration(
                  gradient: AppColors.aiGradient,
                  borderRadius: BorderRadius.circular(24),
                  boxShadow: [
                    BoxShadow(
                      color: AppColors.primary.withValues(alpha: 0.35),
                      blurRadius: 24,
                      offset: const Offset(0, 8),
                    ),
                  ],
                ),
                child: const Icon(
                  Icons.auto_awesome_rounded,
                  size: 40,
                  color: Colors.white,
                ),
              )
              .animate(onPlay: (c) => c.repeat(reverse: true))
              .scale(
                begin: const Offset(0.97, 0.97),
                end: const Offset(1.03, 1.03),
                duration: 1800.ms,
              ),
          const SizedBox(height: 18),
          Text(
            "Hi! I'm your AI Finance Assistant.",
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.headlineMedium,
          ),
          const SizedBox(height: 6),
          Text(
            'How can I help you manage your money today?',
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.bodyMedium,
          ),
          const SizedBox(height: 20),
          SkeuoCard(
            padding: const EdgeInsets.all(16),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceAround,
              children: [
                _MiniOverview(
                  label: 'Income',
                  value: money(finance.totalIncome, compact: true),
                ),
                _MiniOverview(
                  label: 'Spent',
                  value: money(finance.totalExpense, compact: true),
                ),
                _MiniOverview(
                  label: 'Savings',
                  value: money(finance.totalSavings, compact: true),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),
          Align(
            alignment: Alignment.centerLeft,
            child: Text(
              'Suggested Questions',
              style: Theme.of(context).textTheme.titleMedium,
            ),
          ),
          const SizedBox(height: 10),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: suggestions
                .map(
                  (q) => ActionChip(
                    avatar: const Icon(
                      Icons.auto_awesome_rounded,
                      size: 16,
                      color: AppColors.primary,
                    ),
                    label: Text(q),
                    onPressed: () => onSuggestionTap(q),
                  ),
                )
                .toList(),
          ),
        ],
      ),
    );
  }
}

class _MiniOverview extends StatelessWidget {
  const _MiniOverview({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Column(
    children: [
      Text(label, style: Theme.of(context).textTheme.labelSmall),
      const SizedBox(height: 4),
      Text(value, style: Theme.of(context).textTheme.titleMedium),
    ],
  );
}

class _ChatMessageBubble extends StatelessWidget {
  const _ChatMessageBubble({required this.message});

  final AiMessageModel message;

  @override
  Widget build(BuildContext context) {
    final isUser = message.isUser;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final align = isUser ? CrossAxisAlignment.end : CrossAxisAlignment.start;

    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Column(
        crossAxisAlignment: align,
        children: [
          Container(
            constraints: BoxConstraints(
              maxWidth: MediaQuery.of(context).size.width * 0.82,
            ),
            padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 12),
            decoration: BoxDecoration(
              gradient: isUser ? AppColors.aiGradient : null,
              color: isUser
                  ? null
                  : (message.isError
                        ? AppColors.expenseSoft(Theme.of(context).brightness)
                        : (isDark
                              ? AppColors.darkSurface
                              : AppColors.lightSurface)),
              borderRadius: BorderRadius.only(
                topLeft: const Radius.circular(18),
                topRight: const Radius.circular(18),
                bottomLeft: Radius.circular(isUser ? 18 : 4),
                bottomRight: Radius.circular(isUser ? 4 : 18),
              ),
              border: isUser
                  ? null
                  : Border.all(
                      color: isDark
                          ? AppColors.darkBorder
                          : AppColors.lightBorder,
                    ),
            ),
            child: Text(
              message.content,
              style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                color: isUser
                    ? Colors.white
                    : (message.isError
                          ? AppColors.expense(Theme.of(context).brightness)
                          : null),
              ),
            ),
          ),
          if (!isUser && message.responseType != AiResponseType.text) ...[
            const SizedBox(height: 8),
            ConstrainedBox(
              constraints: BoxConstraints(
                maxWidth: MediaQuery.of(context).size.width * 0.88,
              ),
              child: AiRichResponseCard(message: message),
            ),
          ],
        ],
      ),
    );
  }
}

class _TypingIndicatorBubble extends StatelessWidget {
  const _TypingIndicatorBubble({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: Alignment.centerLeft,
      child: SkeuoCard(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        borderRadius: BorderRadius.circular(18),
        child:
            Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(
                      Icons.auto_awesome_rounded,
                      size: 16,
                      color: AppColors.primary,
                    ),
                    const SizedBox(width: 8),
                    Text(
                      message,
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                  ],
                )
                .animate(onPlay: (c) => c.repeat(reverse: true))
                .fade(begin: 0.5, end: 1.0, duration: 700.ms),
      ),
    );
  }
}

class _AnimatedChatComposer extends StatelessWidget {
  const _AnimatedChatComposer({
    required this.controller,
    required this.placeholder,
    required this.isSending,
    required this.onSend,
    required this.onMicTap,
    required this.onAttachTap,
  });

  final TextEditingController controller;
  final String placeholder;
  final bool isSending;
  final VoidCallback onSend;
  final VoidCallback onMicTap;
  final VoidCallback onAttachTap;

  @override
  Widget build(BuildContext context) {
    return SkeuoCard(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
      borderRadius: AppRadius.chip,
      child: Row(
        children: [
          IconButton(
            onPressed: onAttachTap,
            icon: const Icon(Icons.attach_file_rounded, size: 20),
            tooltip: 'Attach receipt',
          ),
          Expanded(
            child: Stack(
              alignment: Alignment.centerLeft,
              children: [
                ValueListenableBuilder<TextEditingValue>(
                  valueListenable: controller,
                  builder: (_, value, _) {
                    if (value.text.isNotEmpty) return const SizedBox.shrink();
                    return IgnorePointer(
                      child: AnimatedSwitcher(
                        duration: const Duration(milliseconds: 350),
                        child: Text(
                          placeholder,
                          key: ValueKey(placeholder),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.bodyMedium,
                        ),
                      ),
                    );
                  },
                ),
                TextField(
                  controller: controller,
                  textInputAction: TextInputAction.send,
                  onSubmitted: (_) => onSend(),
                  decoration: const InputDecoration(
                    border: InputBorder.none,
                    enabledBorder: InputBorder.none,
                    focusedBorder: InputBorder.none,
                    filled: false,
                    contentPadding: EdgeInsets.symmetric(vertical: 10),
                  ),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: onMicTap,
            icon: const Icon(Icons.mic_none_rounded, size: 22),
            tooltip: 'Voice input',
          ),
          GestureDetector(
            onTap: isSending ? null : onSend,
            child: Container(
              width: 40,
              height: 40,
              decoration: const BoxDecoration(
                gradient: AppColors.aiGradient,
                shape: BoxShape.circle,
              ),
              child: isSending
                  ? const Padding(
                      padding: EdgeInsets.all(10),
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                      ),
                    )
                  : const Icon(
                      Icons.send_rounded,
                      color: Colors.white,
                      size: 18,
                    ),
            ),
          ),
        ],
      ),
    );
  }
}
