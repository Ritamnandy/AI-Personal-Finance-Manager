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
