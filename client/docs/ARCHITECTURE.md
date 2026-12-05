# Flowza AI – Flutter Clean Architecture

## Layer Overview
- `lib/core/`: Theme design system (`app_colors.dart`, `app_typography.dart`, `app_spacing.dart`, `app_radius.dart`, `light_theme.dart`, `dark_theme.dart`), constants (`app_constants.dart`, `api_endpoints.dart`), network (`dio_client.dart`, `api_interceptor.dart`, `token_manager.dart`, `api_exceptions.dart`, `api_response.dart`), and secure storage (`secure_storage.dart`).
- `lib/data/`: Typed API models, remote datasources using `DioClient`, and repository implementations.
- `lib/domain/`: Repository interfaces decoupling Providers from Dio implementation details.
- `lib/providers/`: `ChangeNotifier` state managers (`AuthProvider`, `FinanceProvider`, `TransactionProvider`, `BudgetProvider`, `CategoryProvider`, `AnalyticsProvider`, `ChatProvider`, `ProfileProvider`, `ThemeProvider`).
- `lib/app/`: `AppDependencies` (DI container), `AppRouter` (`GoRouter` + `StatefulShellRoute.indexedStack` with 5 persistent branches), and `FlowzaApp`.
- `lib/features/`: Feature-first UI screens (`splash`, `onboarding`, `authentication`, `dashboard`, `transactions`, `categories`, `budget`, `ai_assistant`, `analytics`, `profile`, `settings`).
- `lib/shared/`: Reusable Modern Skeuomorphic UI components (`SkeuoCard`, `TactileButton`, `SkeletonBox`, `StateMessageView`, `MainNavigationShell`, `AnimatedBalanceText`).
