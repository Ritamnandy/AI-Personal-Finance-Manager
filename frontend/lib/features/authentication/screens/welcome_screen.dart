import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../core/constants/app_constants.dart';
import '../../../core/theme/app_colors.dart';
import '../../../providers/auth_provider.dart';
import '../../../shared/widgets/skeuo_card.dart';
import '../../../shared/widgets/tactile_button.dart';
import 'widgets/auth_shared.dart';

class WelcomeScreen extends StatelessWidget {
  const WelcomeScreen({super.key});

  Future<void> _handleGoogle(BuildContext context) async {
    final auth = context.read<AuthProvider>();
    final ok = await auth.signInWithGoogle();
    if (ok && context.mounted) {
      context.go('/home');
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();

    return Scaffold(
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, constraints) => SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 24),
            child: ConstrainedBox(
              constraints: BoxConstraints(
                minHeight: constraints.maxHeight - 48,
              ),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const SizedBox(height: 16),
                  Column(
                    children: [
                      SkeuoCard(
                        padding: const EdgeInsets.all(24),
                        gradient: AppColors.aiGradient,
                        child: const Icon(
                          Icons.auto_awesome_rounded,
                          size: 56,
                          color: Colors.white,
                        ),
                      ).animate().fadeIn().scale(
                        begin: const Offset(0.88, 0.88),
                        end: const Offset(1, 1),
                      ),
                      const SizedBox(height: 24),
                      Text(
                        AppConstants.appName,
                        style: Theme.of(context).textTheme.displayMedium,
                      ),
                      const SizedBox(height: 8),
                      Text(
                        AppConstants.tagline,
                        style: Theme.of(context).textTheme.titleMedium
                            ?.copyWith(color: AppColors.primary),
                      ),
                      const SizedBox(height: 12),
                      Text(
                        'Your intelligent personal finance companion for effortless tracking, smart budgeting, and AI-powered insights.',
                        textAlign: TextAlign.center,
                        style: Theme.of(context).textTheme.bodyMedium
                            ?.copyWith(height: 1.5),
                      ),
                    ],
                  ),
                  Column(
                    children: [
                      if (auth.error != null) ...[
                        AuthErrorBanner(
                          message: auth.error!,
                          onDismiss: auth.clearError,
                        ),
                        const SizedBox(height: 16),
                      ],
                      GoogleAuthButton(
                        label: 'Continue with Google',
                        isLoading: auth.isLoading,
                        onPressed: () => _handleGoogle(context),
                      ),
                      const SizedBox(height: 12),
                      TactileButton(
                        label: 'Sign In',
                        isLoading: auth.isLoading,
                        onPressed: () => context.push('/sign-in'),
                      ),
                      const SizedBox(height: 12),
                      TactileButton(
                        label: 'Create Account',
                        outlined: true,
                        onPressed: () => context.push('/sign-up'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
