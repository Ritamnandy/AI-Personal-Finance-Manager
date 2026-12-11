import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/constants/app_constants.dart';
import '../../core/theme/app_colors.dart';
import '../../providers/auth_provider.dart';
import '../../providers/profile_provider.dart';
import '../../shared/widgets/skeuo_card.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  Future<void> _confirmDeleteAccount(BuildContext context) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Permanently Delete Account'),
        content: const Text(
          'This action cannot be undone. Your account, transactions, budgets, categories, and AI conversation history will be permanently deleted.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            child: Text(
              'Delete Forever',
              style: TextStyle(
                color: AppColors.expense(Theme.of(ctx).brightness),
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ],
      ),
    );
    if (confirmed != true || !context.mounted) return;

    final profile = context.read<ProfileProvider>();
    final ok = await profile.deleteAccount();
    if (!context.mounted) return;

    if (ok) {
      await context.read<AuthProvider>().completeAccountDeletion();
      if (context.mounted) context.go('/welcome');
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            profile.error ?? 'Failed to delete account. Please try again.',
          ),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;
    final profile = context.watch<ProfileProvider>();
    final brightness = Theme.of(context).brightness;

    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            SkeuoCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Environment',
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'API Base URL: ${AppConstants.apiBaseUrl}',
                    style: Theme.of(context).textTheme.bodyMedium,
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Currency: ${user?.currency ?? 'INR'}',
                    style: Theme.of(context).textTheme.bodyMedium,
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            const _FaqSection(),
            const SizedBox(height: 16),
            SkeuoCard(
              child: ListTile(
                contentPadding: EdgeInsets.zero,
                enabled: !profile.isSaving,
                leading: profile.isSaving
                    ? const SizedBox(
                        width: 24,
                        height: 24,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : Icon(
                        Icons.delete_forever_rounded,
                        color: AppColors.expense(brightness),
                      ),
                title: Text(
                  profile.isSaving ? 'Deleting Account...' : 'Delete Account',
                  style: TextStyle(color: AppColors.expense(brightness)),
                ),
                subtitle: const Text(
                  'Permanently remove your account and all data',
                ),
                onTap: profile.isSaving
                    ? null
                    : () => _confirmDeleteAccount(context),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _FaqItem {
  const _FaqItem({required this.question, required this.answer});

  final String question;
  final String answer;
}

class _FaqSection extends StatelessWidget {
  const _FaqSection();

  static const List<_FaqItem> _items = [
    _FaqItem(
      question: 'How does the FinPilot AI Assistant work?',
      answer:
          'You can ask the AI Assistant to summarize your spending, analyze category trends, check budget progress, or log transactions. Any financial change proposed by the assistant requires your confirmation.',
    ),
    _FaqItem(
      question: 'How do budget alerts work?',
      answer:
          'Each budget has an alert threshold (80% by default). As your expenses approach or exceed that threshold, Flowza highlights the budget status so you can adjust spending early.',
    ),
    _FaqItem(
      question: 'How is my account and session data secured?',
      answer:
          'Access and refresh tokens are stored in encrypted device storage and automatically refreshed when needed. Passwords are never stored on the device.',
    ),
    _FaqItem(
      question: 'How do I update my profile picture or name?',
      answer:
          'Go to the Profile tab, tap your avatar to upload a JPEG, PNG, WebP, or AVIF image (up to 5 MB), or tap the edit icon next to your name.',
    ),
    _FaqItem(
      question: 'What happens if I permanently delete my account?',
      answer:
          'Deleting your account permanently removes your profile, transactions, budgets, categories, and AI conversation history from our servers. This action cannot be undone.',
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;

    return SkeuoCard(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(Icons.help_outline_rounded, size: 20),
              const SizedBox(width: 8),
              Text('Frequently Asked Questions', style: textTheme.titleMedium),
            ],
          ),
          const SizedBox(height: 8),
          for (var i = 0; i < _items.length; i++) ...[
            if (i > 0) const Divider(height: 1),
            ExpansionTile(
              tilePadding: EdgeInsets.zero,
              childrenPadding: const EdgeInsets.only(bottom: 12),
              shape: const Border(),
              collapsedShape: const Border(),
              title: Text(
                _items[i].question,
                style: textTheme.bodyLarge?.copyWith(
                  fontWeight: FontWeight.w600,
                ),
              ),
              children: [
                Align(
                  alignment: Alignment.centerLeft,
                  child: Text(_items[i].answer, style: textTheme.bodyMedium),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}
