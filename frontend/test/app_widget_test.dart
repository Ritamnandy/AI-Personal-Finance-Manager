import 'package:frontend/app/app.dart';
import 'package:frontend/core/network/api_response.dart';
import 'package:frontend/core/network/token_manager.dart';
import 'package:frontend/core/storage/secure_storage.dart';
import 'package:frontend/core/theme/theme_provider.dart';
import 'package:frontend/data/models/ai_chat_models.dart';
import 'package:frontend/data/models/analytics_model.dart';
import 'package:frontend/data/models/budget_model.dart';
import 'package:frontend/data/models/category_model.dart';
import 'package:frontend/data/models/transaction_model.dart';
import 'package:frontend/data/models/user_model.dart';
import 'package:frontend/domain/repositories/ai_repository.dart';
import 'package:frontend/domain/repositories/analytics_repository.dart';
import 'package:frontend/domain/repositories/auth_repository.dart';
import 'package:frontend/domain/repositories/budget_repository.dart';
import 'package:frontend/domain/repositories/transaction_repository.dart';
import 'package:frontend/providers/analytics_provider.dart';
import 'package:frontend/providers/auth_provider.dart';
import 'package:frontend/providers/budget_provider.dart';
import 'package:frontend/providers/category_provider.dart';
import 'package:frontend/providers/chat_provider.dart';
import 'package:frontend/providers/finance_provider.dart';
import 'package:frontend/providers/profile_provider.dart';
import 'package:frontend/providers/transaction_provider.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

class _TestAuthRepo implements AuthRepository {
  @override
  Future<UserModel> getCurrentUser() async =>
      const UserModel(id: 'u1', name: 'Ritam', email: 'ritam@flowza.ai');
  @override
  Future<AuthSessionResult> login({
    required String email,
    required String password,
  }) async => AuthSessionResult(
    user: await getCurrentUser(),
    tokens: const TokenPair(accessToken: 'a', refreshToken: 'r'),
  );
  @override
  Future<String> register({
    required String fullName,
    required String email,
    required String password,
  }) async => 'OTP sent';
  @override
  Future<AuthSessionResult> verifyEmail({
    required String email,
    required String otp,
  }) => login(email: email, password: '');
  @override
  Future<String> resendOtp({required String email}) async => 'OTP resent';
  @override
  Future<AuthSessionResult> googleSignIn({required String idToken}) =>
      login(email: 'g@flowza.ai', password: '');
  @override
  Future<void> logout() async {}
  @override
  Future<String?> forgotPassword(String email) async => 'reset-tok';
  @override
  Future<void> resetPassword({
    required String token,
    required String otp,
    required String password,
  }) async {}
  @override
  Future<UserModel> updateProfile({
    String? name,
    String? currency,
    String? avatarUrl,
  }) => getCurrentUser();
  @override
  Future<UserModel> uploadProfileImage(String filePath) => getCurrentUser();
  @override
  Future<void> deleteAccount() async {}
}

class _TestAnalyticsRepo implements AnalyticsRepository {
  int dashboardCalls = 0;

  @override
  Future<DashboardSummaryModel> getDashboard() async {
    dashboardCalls++;
    return DashboardSummaryModel(
      totalBalance: 25479.50 + (dashboardCalls > 1 ? 5000 : 0),
      totalIncome: 50820 + (dashboardCalls > 1 ? 5000 : 0),
      totalExpense: 25340.50,
      totalSavings: 25479.50,
      monthlyGrowthPercent: 12.4,
      aiInsight: "You're spending 28% less on dining this month.",
      weeklySpending: const [1200, 900, 1850, 740, 2100, 1600, 950],
      recentTransactions: [
        TransactionModel(
          id: 't1',
          amount: 450,
          type: TransactionType.expense,
          categoryId: 'c1',
          categoryName: 'Food & Dining',
          description: 'Blue Tokai Coffee',
          date: DateTime(2026, 12, 1),
        ),
      ],
    );
  }

  @override
  Future<List<MonthlyAnalyticsPoint>> getMonthlyAnalytics({
    int months = 6,
  }) async => const [
    MonthlyAnalyticsPoint(
      label: 'Nov',
      income: 48000,
      expense: 24000,
      savings: 24000,
    ),
  ];

  @override
  Future<List<CategoryBreakdownItem>> getCategoryBreakdown({
    String period = 'monthly',
  }) async => const [
    CategoryBreakdownItem(
      category: 'Food & Dining',
      amount: 8500,
      percentage: 35,
    ),
  ];

  @override
  Future<FinancialReportModel> getMonthlyReport({
    int? month,
    int? year,
  }) async => FinancialReportModel(
    id: 'r1',
    title: 'Monthly Report',
    periodLabel: 'Dec 2026',
    totalIncome: 50820,
    totalExpense: 25340.50,
    totalSavings: 25479.50,
    savingsRatePercent: 50.1,
    highlights: const ['Saved 50.1% of income'],
    generatedAt: DateTime(2026, 12, 5),
  );

  @override
  Future<FinancialReportModel> generateReport({int? month, int? year}) =>
      getMonthlyReport(month: month, year: year);
}

class _TestTxRepo implements TransactionRepository {
  final List<TransactionModel> items = [
    TransactionModel(
      id: 't1',
      amount: 450,
      type: TransactionType.expense,
      categoryId: 'c1',
      categoryName: 'Food & Dining',
      description: 'Blue Tokai Coffee',
      date: DateTime(2026, 12, 1),
    ),
  ];

  @override
  Future<List<AccountOption>> getAccounts() async => const [
    AccountOption(id: 'account-1', name: 'Main Wallet'),
  ];

  @override
  Future<PaginatedResponse<TransactionModel>> getTransactions(
    TransactionFilterParams params, {
    CancelToken? cancelToken,
  }) async => PaginatedResponse(
    items: List.from(items),
    page: 1,
    limit: 20,
    total: items.length,
    hasMore: false,
  );

  @override
  Future<TransactionModel> createTransaction(TransactionModel tx) async {
    final created = tx.copyWith(id: 't-${items.length + 1}');
    items.insert(0, created);
    return created;
  }

  @override
  Future<TransactionModel> updateTransaction(
    String id,
    TransactionModel tx,
  ) async => tx;

  @override
  Future<void> deleteTransaction(String id) async {
    items.removeWhere((e) => e.id == id);
  }

  @override
  Future<List<CategoryModel>> getCategories() async => const [
    CategoryModel(id: 'c1', name: 'Food & Dining', type: 'EXPENSE'),
  ];

  @override
  Future<CategoryModel> createCategory(CategoryModel category) async =>
      category;

  @override
  Future<void> deleteCategory(String id) async {}
}

class _TestBudgetRepo implements BudgetRepository {
  @override
  Future<BudgetOverviewModel> getBudgets({int? month, int? year}) async =>
      const BudgetOverviewModel(
        totalBudget: 25000,
        totalSpent: 8500,
        totalRemaining: 16500,
        budgets: [
          BudgetModel(
            id: 'b1',
            categoryId: 'c1',
            categoryName: 'Food & Dining',
            limitAmount: 10000,
            spentAmount: 8500,
            remainingAmount: 1500,
            month: 12,
            year: 2026,
            status: BudgetStatus.warning,
          ),
        ],
      );

  @override
  Future<BudgetModel> createBudget(BudgetModel budget) async => budget;

  @override
  Future<BudgetModel> updateBudget(String id, BudgetModel budget) async =>
      budget;

  @override
  Future<void> deleteBudget(String id) async {}
}

class _TestAiRepo implements AiRepository {
  @override
  Future<AiChatReply> sendMessage({
    required String message,
    String? conversationId,
    void Function(String status)? onProgress,
  }) async => AiChatReply(
    conversationId: 'conv-1',
    message: AiMessageModel(
      id: 'm1',
      role: AiMessageRole.assistant,
      content: 'Added ₹5,000 income to your account.',
      responseType: AiResponseType.transactionConfirmation,
      createdAt: DateTime(2026, 12, 5),
      metadata: const {
        'transactionId': 'tx-99',
        'type': 'INCOME',
        'amount': 5000,
        'category': 'Salary',
        'description': 'Freelance bonus',
      },
    ),
  );

  @override
  Future<List<AiConversationModel>> getConversations() async => const [];

  @override
  Future<List<AiMessageModel>> getMessages(String conversationId) async =>
      const [];

  @override
  Future<void> deleteConversation(String conversationId) async {}
}

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));

  testWidgets('Authenticated dashboard, 5-tab navigation, and AI sync', (
    tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(430, 932));

    final storage = InMemoryTokenStorage();
    await storage.saveTokens(accessToken: 'acc', refreshToken: 'ref');
    final tokenManager = TokenManager(storage: storage);
    final authRepo = _TestAuthRepo();
    final analyticsRepo = _TestAnalyticsRepo();
    final txRepo = _TestTxRepo();
    final budgetRepo = _TestBudgetRepo();
    final aiRepo = _TestAiRepo();

    final authProvider = AuthProvider(
      repository: authRepo,
      tokenManager: tokenManager,
    );
    await authProvider.initialize();

    final financeProvider = FinanceProvider(analyticsRepository: analyticsRepo);
    final budgetProvider = BudgetProvider(
      repository: budgetRepo,
      onMutated: financeProvider.loadDashboard,
    );
    final txProvider = TransactionProvider(
      repository: txRepo,
      onMutated: financeProvider.loadDashboard,
    );
    final chatProvider = ChatProvider(
      repository: aiRepo,
      onFinancialMutation: financeProvider.loadDashboard,
    );

    await tester.pumpWidget(
      MultiProvider(
        providers: [
          ChangeNotifierProvider(create: (_) => ThemeProvider()..load()),
          ChangeNotifierProvider.value(value: authProvider),
          ChangeNotifierProvider.value(value: financeProvider),
          ChangeNotifierProvider.value(value: txProvider),
          ChangeNotifierProvider.value(value: budgetProvider),
          ChangeNotifierProvider(
            create: (_) => CategoryProvider(repository: txRepo),
          ),
          ChangeNotifierProvider(
            create: (_) => AnalyticsProvider(repository: analyticsRepo),
          ),
          ChangeNotifierProvider.value(value: chatProvider),
          ChangeNotifierProvider(
            create: (_) => ProfileProvider(repository: authRepo),
          ),
        ],
        child: const FlowzaApp(initialLocation: '/home'),
      ),
    );

    await tester.pumpAndSettle();

    expect(find.text('Total Balance'), findsOneWidget);
    expect(
      find.text("You're spending 28% less on dining this month."),
      findsOneWidget,
    );

    // Navigate to AI Assistant tab (center icon)
    await tester.tap(find.byIcon(Icons.auto_awesome_rounded).last);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));
    expect(find.text("Hi! I'm your AI Finance Assistant."), findsOneWidget);

    // Send a quick suggestion and verify rich card + financial sync
    await tester.tap(find.text('Add ₹5,000 income.'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));

    expect(find.text('Income Recorded'), findsOneWidget);
    expect(analyticsRepo.dashboardCalls, greaterThanOrEqualTo(2));

    // Navigate to Budget tab
    await tester.tap(find.byIcon(Icons.pie_chart_rounded));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Category Budgets'), findsOneWidget);
    expect(find.text('Food & Dining'), findsOneWidget);

    await tester.binding.setSurfaceSize(null);
  });
}
