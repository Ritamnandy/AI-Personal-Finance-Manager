/// Centralized, configurable REST API endpoint definitions.
/// All paths are relative to [AppConstants.apiBaseUrl] and mirror `server/src/app.ts`.
abstract final class ApiEndpoints {
  static const String apiPrefix = '/api/v1';

  // Health
  static const String health = '/';

  // Authentication (`/api/v1/auth`)
  static const String register = '$apiPrefix/auth/register';
  static const String verifyEmail = '$apiPrefix/auth/verify';
  static const String resendOtp = '$apiPrefix/auth/resend-otp';
  static const String login = '$apiPrefix/auth/login';
  static const String googleAuth = '$apiPrefix/auth/google';
  static const String refresh = '$apiPrefix/auth/refreshtoken';
  static const String logout = '$apiPrefix/auth/logout';
  static const String forgotPassword = '$apiPrefix/auth/forgot-password';
  static const String resetPassword = '$apiPrefix/auth/reset-password';
  static const String me = '$apiPrefix/users/me';

  // User (`/api/v1/users`)
  static const String userProfile = '$apiPrefix/users/me';
  static const String userProfileImage = '$apiPrefix/users/me/profile-image';
  // Note: server does not expose a user self-delete endpoint; kept for interface compatibility.
  static const String deleteAccount = '$apiPrefix/users/me';

  // Accounts (`/api/v1/accounts`)
  static const String accounts = '$apiPrefix/accounts';
  static String accountById(String id) => '$accounts/$id';

  // Transactions (`/api/v1/transactions`)
  static const String transactions = '$apiPrefix/transactions';
  static String transactionById(String id) => '$transactions/$id';

  // Categories (`/api/v1/categories`)
  static const String categories = '$apiPrefix/categories';
  static const String categoriesSearch = '$apiPrefix/categories/search';
  static String categoryById(String id) => '$categories/$id';

  // Budgets (`/api/v1/budgets`)
  static const String budgets = '$apiPrefix/budgets';
  static const String budgetsSummary = '$apiPrefix/budgets/summary';
  static String budgetById(String id) => '$budgets/$id';
  static String budgetProgress(String id) => '$budgets/$id/progress';

  // Analytics (`/api/v1/analytics`)
  static const String analyticsOverview = '$apiPrefix/analytics/overview';
  static const String analyticsMonthly = '$apiPrefix/analytics/monthly';
  static const String analyticsCategories = '$apiPrefix/analytics/categories';
  static const String analyticsTrends = '$apiPrefix/analytics/trends';
  static const String analyticsTrendsMonthly =
      '$apiPrefix/analytics/trends/monthly';
  static const String analyticsComparison = '$apiPrefix/analytics/comparison';

  // Reports (`/api/v1/reports`)
  static const String reportsMonthly = '$apiPrefix/reports/monthly';
  static const String reportsCustom = '$apiPrefix/reports/custom';
  static const String reportsCategories = '$apiPrefix/reports/categories';
  static const String reportsBudgets = '$apiPrefix/reports/budgets';

  // AI Assistant (`/api/v1/ai`)
  static const String aiChat = '$apiPrefix/ai/chat';
  static const String aiChatStream = '$apiPrefix/ai/chat/stream';
  static const String aiConversations = '$apiPrefix/ai/conversations';
  static String aiConversationById(String id) => '$aiConversations/$id';
  static String aiConversationMessages(String id) =>
      '$aiConversations/$id/messages';
}
