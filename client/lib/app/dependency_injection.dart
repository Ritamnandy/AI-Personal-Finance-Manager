import 'package:flutter/foundation.dart';
import 'package:provider/provider.dart';
import 'package:provider/single_child_widget.dart';

import '../core/constants/app_constants.dart';
import '../core/network/dio_client.dart';
import '../core/network/token_manager.dart';
import '../core/storage/secure_storage.dart';
import '../core/theme/theme_provider.dart';
import '../data/datasources/remote/ai_remote_datasource.dart';
import '../data/datasources/remote/analytics_remote_datasource.dart';
import '../data/datasources/remote/auth_remote_datasource.dart';
import '../data/datasources/remote/budget_remote_datasource.dart';
import '../data/datasources/remote/transaction_remote_datasource.dart';
import '../data/datasources/remote/user_remote_datasource.dart';
import '../data/repositories/ai_repository_impl.dart';
import '../data/repositories/analytics_repository_impl.dart';
import '../data/repositories/auth_repository_impl.dart';
import '../data/repositories/budget_repository_impl.dart';
import '../data/repositories/transaction_repository_impl.dart';
import '../domain/repositories/ai_repository.dart';
import '../domain/repositories/analytics_repository.dart';
import '../domain/repositories/auth_repository.dart';
import '../domain/repositories/budget_repository.dart';
import '../domain/repositories/transaction_repository.dart';
import '../providers/analytics_provider.dart';
import '../providers/auth_provider.dart';
import '../providers/budget_provider.dart';
import '../providers/category_provider.dart';
import '../providers/chat_provider.dart';
import '../providers/finance_provider.dart';
import '../providers/profile_provider.dart';
import '../providers/transaction_provider.dart';

/// Application-wide dependency container wiring Dio, SecureStorage,
/// Repositories, and Providers.
class AppDependencies {
  AppDependencies({
    SecureTokenStorage? tokenStorage,
    DioClient? dioClient,
    GoogleSignInClient? googleSignInClient,
  }) {
    this.tokenStorage = tokenStorage ?? FlutterSecureTokenStorage();
    tokenManager = TokenManager(storage: this.tokenStorage);
    this.dioClient =
        dioClient ??
        DioClient(
          baseUrl: AppConstants.apiBaseUrl,
          tokenManager: tokenManager,
          enableLogging: !kReleaseMode && !AppConstants.isProduction,
        );

    final authRemote = AuthRemoteDataSource(this.dioClient);
    final userRemote = UserRemoteDataSource(this.dioClient);
    final txRemote = TransactionRemoteDataSource(this.dioClient);
    final budgetRemote = BudgetRemoteDataSource(this.dioClient);
    final analyticsRemote = AnalyticsRemoteDataSource(this.dioClient);
    final aiRemote = AiRemoteDataSource(this.dioClient);

    authRepository = AuthRepositoryImpl(
      remote: authRemote,
      userRemote: userRemote,
      tokenManager: tokenManager,
    );
    transactionRepository = TransactionRepositoryImpl(txRemote);
    budgetRepository = BudgetRepositoryImpl(budgetRemote);
    analyticsRepository = AnalyticsRepositoryImpl(analyticsRemote);
    aiRepository = AiRepositoryImpl(aiRemote);

    themeProvider = ThemeProvider()..load();
    authProvider = AuthProvider(
      repository: authRepository,
      tokenManager: tokenManager,
      googleClient: googleSignInClient,
    );
    tokenManager.onSessionExpired = authProvider.handleSessionExpired;

    financeProvider = FinanceProvider(analyticsRepository: analyticsRepository);
    budgetProvider = BudgetProvider(
      repository: budgetRepository,
      onMutated: financeProvider.loadDashboard,
    );
    transactionProvider = TransactionProvider(
      repository: transactionRepository,
      onMutated: _syncAfterMutation,
    );
    categoryProvider = CategoryProvider(repository: transactionRepository);
    analyticsProvider = AnalyticsProvider(repository: analyticsRepository);
    chatProvider = ChatProvider(
      repository: aiRepository,
      onFinancialMutation: _syncAfterMutation,
    );
    profileProvider = ProfileProvider(repository: authRepository);
  }

  late final SecureTokenStorage tokenStorage;
  late final TokenManager tokenManager;
  late final DioClient dioClient;

  late final AuthRepository authRepository;
  late final TransactionRepository transactionRepository;
  late final BudgetRepository budgetRepository;
  late final AnalyticsRepository analyticsRepository;
  late final AiRepository aiRepository;

  late final ThemeProvider themeProvider;
  late final AuthProvider authProvider;
  late final FinanceProvider financeProvider;
  late final TransactionProvider transactionProvider;
  late final BudgetProvider budgetProvider;
  late final CategoryProvider categoryProvider;
  late final AnalyticsProvider analyticsProvider;
  late final ChatProvider chatProvider;
  late final ProfileProvider profileProvider;

  Future<void> _syncAfterMutation() async {
    await Future.wait([
      financeProvider.loadDashboard(),
      budgetProvider.loadBudgets(),
    ]);
  }

  List<SingleChildWidget> get providers => [
    ChangeNotifierProvider<ThemeProvider>.value(value: themeProvider),
    ChangeNotifierProvider<AuthProvider>.value(value: authProvider),
    ChangeNotifierProvider<FinanceProvider>.value(value: financeProvider),
    ChangeNotifierProvider<TransactionProvider>.value(
      value: transactionProvider,
    ),
    ChangeNotifierProvider<BudgetProvider>.value(value: budgetProvider),
    ChangeNotifierProvider<CategoryProvider>.value(value: categoryProvider),
    ChangeNotifierProvider<AnalyticsProvider>.value(value: analyticsProvider),
    ChangeNotifierProvider<ChatProvider>.value(value: chatProvider),
    ChangeNotifierProvider<ProfileProvider>.value(value: profileProvider),
  ];
}
