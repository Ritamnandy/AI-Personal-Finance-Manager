# Flowza AI

Flowza is a Flutter personal finance frontend organized by feature. It uses Material UI, Provider, GoRouter's `StatefulShellRoute.indexedStack`, FL Chart, Google Fonts, and Shared Preferences.

## Source layout

```text
lib/
  main.dart
  core/
    app.dart
    constants/       shared design colors
    network/         API boundary placeholder
    routing/         GoRouter configuration
    theme/           theme and preference provider
    utils/           currency and iterable helpers
    widgets/         reusable shell and UI components
  features/
    authentication/  models, provider, mock service, screens
    dashboard/       shared finance provider, home, dashboard cards
    transactions/    model, filters, mock repository, forms and screens
    budget/          budget model, facade provider, repository and screen
    reports/         period provider and insights screen
    ai_assistant/    message model, provider, mock service and screen
    profile/         profile screen
```

The dashboard `FinanceProvider` remains the single in-memory source for financial data. Feature providers and repositories delegate to it instead of keeping duplicate totals or transaction lists.

## Run

```sh
flutter pub get
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000
```

The default API URL targets a backend running on port `3000` on the host machine
when the client runs in the Android emulator. Override `API_BASE_URL` for a
different host or port. In development, failed API requests and response
decoding errors are written to the `flutter run` terminal with an `[API]` tag;
request and response bodies are omitted.

## Included

- Five persistent destinations: Home, Activity, Ask AI, Budget, and Profile.
- Shared transaction, budget, savings, and category calculations.
- Add, edit, and delete transactions; create, edit, and delete budgets.
- Mock assistant actions for adding income/expenses, creating budgets, checking spending, and confirming transaction deletion.
- Income, expense, category, and monthly summary cards plus spending charts.
- Demo sign-in, sign-up, password reset, Google sign-in UI, and light/dark/system theme selection.
- Local persistence for transactions and theme preferences.

All financial and authentication flows are illustrative. There is no backend, live AI service, bank connection, or real OAuth flow.

## Verify

```sh
flutter analyze
flutter test
```
