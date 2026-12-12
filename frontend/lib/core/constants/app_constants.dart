import 'package:flutter_dotenv/flutter_dotenv.dart';

/// Environment and application-level configuration constants.
/// Values are resolved from `.env` (via `flutter_dotenv`) first,
/// then `--dart-define`, then safe defaults.
abstract final class AppConstants {
  static const String appName = 'FinPilot';
  static const String tagline = 'Clarity for every dollar you earn and spend';

  static String _env(String key, String fallback) {
    if (dotenv.isInitialized) {
      final value = dotenv.maybeGet(key);
      if (value != null && value.trim().isNotEmpty) {
        return value.trim();
      }
    }
    return fallback;
  }

  static const String _dartDefineBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:3000',
  );

  static const String _dartDefineEnv = String.fromEnvironment(
    'APP_ENV',
    defaultValue: 'development',
  );

  static const String _dartDefineGoogleClientId = String.fromEnvironment(
    'GOOGLE_SERVER_CLIENT_ID',
    defaultValue: '',
  );

  static String get apiBaseUrl => _env('API_BASE_URL', _dartDefineBaseUrl);

  static String get environment => _env('APP_ENV', _dartDefineEnv);

  static String get googleServerClientId =>
      _env('GOOGLE_SERVER_CLIENT_ID', _dartDefineGoogleClientId);

  static bool get isProduction => environment == 'production';

  static const Duration connectTimeout = Duration(seconds: 30);
  static const Duration receiveTimeout = Duration(seconds: 30);
  static const Duration sendTimeout = Duration(seconds: 30);

  static const int defaultPageSize = 20;
}
