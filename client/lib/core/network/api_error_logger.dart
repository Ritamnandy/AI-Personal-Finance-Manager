import 'dart:developer' as developer;

import 'package:flutter/foundation.dart';

import '../constants/app_constants.dart';

/// Writes API and response decoding failures to the `flutter run` terminal.
/// Request and response bodies are deliberately omitted to protect user data.
abstract final class ApiErrorLogger {
  static void log(
    Object error, {
    String? method,
    String? path,
    int? statusCode,
    StackTrace? stackTrace,
  }) {
    if (kReleaseMode || AppConstants.isProduction) return;
    final details = <String>[
      ?method,
      ?path,
      if (statusCode != null) 'status=$statusCode',
      'error=$error',
    ].join(' ');
    developer.log(
      '[API] $details',
      name: 'flowza.api',
      level: 1000,
      stackTrace: stackTrace,
    );
  }
}
