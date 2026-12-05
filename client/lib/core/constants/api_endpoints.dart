/// Centralized, configurable REST API endpoint definitions.
/// All paths are relative to [AppConstants.apiBaseUrl].
abstract final class ApiEndpoints {
  static const String apiPrefix = '/api/v1';

  // Authentication
  static const String register = '$apiPrefix/auth/register';
  static const String login = '$apiPrefix/auth/login';
  static const String googleAuth = '$apiPrefix/auth/google';
  static const String refresh = '$apiPrefix/auth/refresh';
  static const String logout = '$apiPrefix/auth/logout';
  static const String forgotPassword = '$apiPrefix/auth/forgot-password';
  static const String verifyOtp = '$apiPrefix/auth/verify-otp';
  static const String resetPassword = '$apiPrefix/auth/reset-password';
  static const String me = '$apiPrefix/auth/me';

  // User
  static const String userProfile = '$apiPrefix/users/profile';
  static const String deleteAccount = '$apiPrefix/users/account';

  // Transactions
  static const String transactions = '$apiPrefix/transactions';
  static String transactionById(String id) => '$transactions/$id';

  // Categories
  static const String categories = '$apiPrefix/categories';
  static String categoryById(String id) => '$categories/$id';

  // Budgets
  static const String budgets = '$apiPrefix/budgets';
  static String budgetById(String id) => '$budgets/$id';

  // Analytics
  static const String analyticsDashboard = '$apiPrefix/analytics/dashboard';
  static const String analyticsMonthly = '$apiPrefix/analytics/monthly';
  static const String analyticsCategories = '$apiPrefix/analytics/categories';
  static const String analyticsTrends = '$apiPrefix/analytics/trends';

  // Reports
  static const String reportsMonthly = '$apiPrefix/reports/monthly';
  static String reportById(String id) => '$apiPrefix/reports/$id';
  static const String reportsGenerate = '$apiPrefix/reports/generate';

  // AI Assistant
  static const String aiChat = '$apiPrefix/ai/chat';
  static const String aiConversations = '$apiPrefix/ai/conversations';
  static String aiConversationById(String id) => '$aiConversations/$id';
  static String aiConversationMessages(String id) =>
      '$aiConversations/$id/messages';
}
