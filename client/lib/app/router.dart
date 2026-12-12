import 'package:go_router/go_router.dart';

import '../data/models/budget_model.dart';
import '../features/ai_assistant/assistant_screen.dart';
import '../features/analytics/insights_screen.dart';
import '../features/authentication/screens/email_verification_screen.dart';
import '../features/authentication/screens/forgot_password_screen.dart';
import '../features/authentication/screens/otp_verification_screen.dart';
import '../features/authentication/screens/reset_password_screen.dart';
import '../features/authentication/screens/sign_in_screen.dart';
import '../features/authentication/screens/sign_up_screen.dart';
import '../features/authentication/screens/welcome_screen.dart';
import '../features/budget/budget_detail_screen.dart';
import '../features/budget/budget_screen.dart';
import '../features/categories/categories_screen.dart';
import '../features/dashboard/home_screen.dart';
import '../features/onboarding/onboarding_screen.dart';
import '../features/profile/profile_screen.dart';
import '../features/settings/settings_screen.dart';
import '../features/splash/splash_screen.dart';
import '../features/transactions/transactions_screen.dart';
import '../providers/auth_provider.dart';
import '../shared/widgets/main_navigation_shell.dart';

class AppRouter {
  AppRouter(
    this.authProvider, {
    String initialLocation = '/splash',
    bool allowUnauthenticatedRoutes = false,
  }) {
    router = GoRouter(
      initialLocation: initialLocation,
      refreshListenable: authProvider,
      redirect: (context, state) {
        if (allowUnauthenticatedRoutes) return null;
        final loc = state.matchedLocation;
        const publicPaths = {
          '/splash',
          '/onboarding',
          '/welcome',
          '/sign-in',
          '/sign-up',
          '/forgot-password',
          '/verify-otp',
          '/reset-password',
          '/verify-email',
        };

        final status = authProvider.status;
        if (status == AuthStatus.unknown) {
          return loc == '/splash' ? null : '/splash';
        }

        if (status == AuthStatus.requiresVerification) {
          return loc == '/verify-email' ? null : '/verify-email';
        }

        if (status == AuthStatus.unauthenticated) {
          if (publicPaths.contains(loc)) return null;
          return '/welcome';
        }

        // Authenticated user visiting auth/splash routes -> send to Home.
        if (status == AuthStatus.authenticated &&
            (loc == '/splash' ||
                loc == '/onboarding' ||
                loc == '/welcome' ||
                loc == '/sign-in' ||
                loc == '/sign-up' ||
                loc == '/verify-email')) {
          return '/home';
        }

        return null;
      },
      routes: [
        GoRoute(path: '/splash', builder: (_, _) => const SplashScreen()),
        GoRoute(
          path: '/onboarding',
          builder: (_, _) => const OnboardingScreen(),
        ),
        GoRoute(path: '/welcome', builder: (_, _) => const WelcomeScreen()),
        GoRoute(path: '/sign-in', builder: (_, _) => const SignInScreen()),
        GoRoute(path: '/sign-up', builder: (_, _) => const SignUpScreen()),
        GoRoute(
          path: '/forgot-password',
          builder: (_, _) => const ForgotPasswordScreen(),
        ),
        GoRoute(
          path: '/verify-otp',
          builder: (_, state) =>
              OtpVerificationScreen(email: state.extra as String?),
        ),
        GoRoute(
          path: '/reset-password',
          builder: (_, state) {
            final extra = state.extra as Map<String, String>?;
            return ResetPasswordScreen(
              email: extra?['email'],
              otp: extra?['otp'],
            );
          },
        ),
        GoRoute(
          path: '/verify-email',
          builder: (_, _) => const EmailVerificationScreen(),
        ),
        StatefulShellRoute.indexedStack(
          builder: (_, _, shell) => MainNavigationShell(navigationShell: shell),
          branches: [
            StatefulShellBranch(
              routes: [
                GoRoute(
                  path: '/home',
                  builder: (_, _) => const HomeScreen(),
                  routes: [
                    GoRoute(
                      path: 'insights',
                      builder: (_, _) => const InsightsScreen(),
                    ),
                    GoRoute(
                      path: 'categories',
                      builder: (_, _) => const CategoriesScreen(),
                    ),
                  ],
                ),
              ],
            ),
            StatefulShellBranch(
              routes: [
                GoRoute(
                  path: '/transactions',
                  builder: (_, _) => const TransactionsScreen(),
                ),
              ],
            ),
            StatefulShellBranch(
              routes: [
                GoRoute(
                  path: '/ai-assistant',
                  builder: (_, _) => const AssistantScreen(),
                ),
              ],
            ),
            StatefulShellBranch(
              routes: [
                GoRoute(
                  path: '/budget',
                  builder: (_, _) => const BudgetScreen(),
                  routes: [
                    GoRoute(
                      path: ':id',
                      builder: (_, state) {
                        final budget = state.extra as BudgetModel?;
                        if (budget == null) return const BudgetScreen();
                        return BudgetDetailScreen(budget: budget);
                      },
                    ),
                  ],
                ),
              ],
            ),
            StatefulShellBranch(
              routes: [
                GoRoute(
                  path: '/profile',
                  builder: (_, _) => const ProfileScreen(),
                  routes: [
                    GoRoute(
                      path: 'settings',
                      builder: (_, _) => const SettingsScreen(),
                    ),
                  ],
                ),
              ],
            ),
          ],
        ),
      ],
    );
  }

  final AuthProvider authProvider;
  late final GoRouter router;
}
