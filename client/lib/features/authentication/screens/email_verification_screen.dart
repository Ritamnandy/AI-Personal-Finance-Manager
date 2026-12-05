import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../core/theme/app_colors.dart';
import '../../../providers/auth_provider.dart';
import '../../../shared/widgets/skeuo_card.dart';
import '../../../shared/widgets/tactile_button.dart';

class EmailVerificationScreen extends StatelessWidget {
  const EmailVerificationScreen({super.key});

  Future<void> _checkVerification(BuildContext context) async {
    final auth = context.read<AuthProvider>();
    await auth.initialize();
    if (!context.mounted) return;
    if (auth.user?.emailVerified ?? false) {
      auth.markEmailVerified();
      context.go('/home');
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Email is not verified yet. Please check your inbox.'),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final email = auth.user?.email ?? 'your email';

    return Scaffold(
      appBar: AppBar(title: const Text('Verify Email')),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              SkeuoCard(
                padding: const EdgeInsets.all(28),
                gradient: AppColors.aiGradient,
                child: const Icon(
                  Icons.mark_email_unread_rounded,
                  size: 54,
                  color: Colors.white,
                ),
              ),
              const SizedBox(height: 24),
              Text(
                'Check your inbox',
                style: Theme.of(context).textTheme.headlineMedium,
              ),
              const SizedBox(height: 8),
              Text(
                'We sent a verification link to $email. Please verify your email to continue.',
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 28),
              TactileButton(
                label: 'I have verified my email',
                isLoading: auth.isLoading,
                onPressed: () => _checkVerification(context),
              ),
              const SizedBox(height: 12),
              TextButton(
                onPressed: () async {
                  await auth.logout();
                  if (context.mounted) context.go('/sign-in');
                },
                child: const Text('Back to Sign In'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
