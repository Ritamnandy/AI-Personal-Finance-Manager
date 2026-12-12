import 'package:dio/dio.dart';

/// User-friendly, structured exception hierarchy for all network & API errors.
/// Never exposes raw server stack traces to the UI.
sealed class ApiException implements Exception {
  const ApiException({required this.message, this.statusCode, this.code});

  final String message;
  final int? statusCode;
  final String? code;

  @override
  String toString() => 'ApiException($statusCode, $code): $message';
}

final class NetworkException extends ApiException {
  const NetworkException({
    super.message =
        'No internet connection. Please check your network and try again.',
    super.code = 'NETWORK_ERROR',
  });
}

final class TimeoutException extends ApiException {
  const TimeoutException({
    super.message = 'The request timed out. Please try again.',
    super.code = 'TIMEOUT',
  });
}

final class RequestCancelledException extends ApiException {
  const RequestCancelledException({
    super.message = 'Request was cancelled.',
    super.code = 'CANCELLED',
  });
}

final class BadRequestException extends ApiException {
  const BadRequestException({
    required super.message,
    super.statusCode = 400,
    super.code = 'BAD_REQUEST',
  });
}

final class UnauthorizedException extends ApiException {
  const UnauthorizedException({
    super.message = 'Your session has expired. Please sign in again.',
    super.statusCode = 401,
    super.code = 'UNAUTHORIZED',
  });
}

final class ForbiddenException extends ApiException {
  const ForbiddenException({
    super.message = 'You do not have permission to perform this action.',
    super.statusCode = 403,
    super.code = 'FORBIDDEN',
  });
}

final class NotFoundException extends ApiException {
  const NotFoundException({
    super.message = 'The requested resource was not found.',
    super.statusCode = 404,
    super.code = 'NOT_FOUND',
  });
}

final class ConflictException extends ApiException {
  const ConflictException({
    super.message =
        'This resource already exists or conflicts with current state.',
    super.statusCode = 409,
    super.code = 'CONFLICT',
  });
}

final class ValidationException extends ApiException {
  const ValidationException({
    required super.message,
    this.fieldErrors = const {},
    super.statusCode = 422,
    super.code = 'VALIDATION_ERROR',
  });

  final Map<String, String> fieldErrors;
}

final class RateLimitException extends ApiException {
  const RateLimitException({
    super.message = 'Too many requests. Please wait a moment and try again.',
    super.statusCode = 429,
    super.code = 'RATE_LIMITED',
  });
}

final class ServerException extends ApiException {
  const ServerException({
    super.message =
        'Something went wrong on our server. Please try again later.',
    super.statusCode = 500,
    super.code = 'SERVER_ERROR',
  });
}

final class ParseException extends ApiException {
  const ParseException({
    super.message = 'Received an unexpected response format from the server.',
    super.code = 'PARSE_ERROR',
  });
}

/// Converts [DioException] or arbitrary errors into a safe [ApiException].
abstract final class ApiExceptionMapper {
  static ApiException fromDio(DioException error) {
    switch (error.type) {
      case DioExceptionType.connectionTimeout:
      case DioExceptionType.sendTimeout:
      case DioExceptionType.receiveTimeout:
      case DioExceptionType.transformTimeout:
        return const TimeoutException();
      case DioExceptionType.cancel:
        return const RequestCancelledException();
      case DioExceptionType.connectionError:
        return const NetworkException();
      case DioExceptionType.badCertificate:
        return const NetworkException(
          message: 'Secure connection failed. Please check your network.',
        );
      case DioExceptionType.badResponse:
        return fromStatusCode(error.response?.statusCode, error.response?.data);
      case DioExceptionType.unknown:
        if (error.error is FormatException) {
          return const ParseException();
        }
        return const NetworkException(
          message: 'Unable to reach the server. Please check your connection.',
        );
    }
  }

  static ApiException fromStatusCode(int? statusCode, dynamic data) {
    final extractedMessage = _extractMessage(data);

    switch (statusCode) {
      case 400:
        return BadRequestException(
          message:
              extractedMessage ?? 'Invalid request. Please check your input.',
        );
      case 401:
        return UnauthorizedException(
          message:
              extractedMessage ??
              'Your session has expired. Please sign in again.',
        );
      case 403:
        return ForbiddenException(
          message:
              extractedMessage ??
              'You do not have permission to perform this action.',
        );
      case 404:
        return NotFoundException(
          message: extractedMessage ?? 'The requested resource was not found.',
        );
      case 409:
        return ConflictException(
          message:
              extractedMessage ?? 'A conflict occurred with existing data.',
        );
      case 422:
        return ValidationException(
          message: extractedMessage ?? 'Please review the highlighted fields.',
          fieldErrors: _extractFieldErrors(data),
        );
      case 429:
        return const RateLimitException();
      default:
        if (statusCode != null && statusCode >= 500) {
          return ServerException(statusCode: statusCode);
        }
        return BadRequestException(
          message: extractedMessage ?? 'Request failed. Please try again.',
          statusCode: statusCode,
        );
    }
  }

  static String? _extractMessage(dynamic data) {
    if (data is Map<String, dynamic>) {
      final msg = data['message'] ?? data['error'];
      if (msg is String && msg.trim().isNotEmpty) {
        // Avoid leaking raw stack traces if a backend accidentally includes one.
        final firstLine = msg.split('\n').first.trim();
        return firstLine.length > 220
            ? '${firstLine.substring(0, 220)}...'
            : firstLine;
      }
      if (msg is Map<String, dynamic> && msg['message'] is String) {
        return msg['message'] as String;
      }
    }
    return null;
  }

  static Map<String, String> _extractFieldErrors(dynamic data) {
    if (data is! Map<String, dynamic>) return const {};
    final errors = data['errors'];
    if (errors is Map<String, dynamic>) {
      return errors.map((k, v) => MapEntry(k, v.toString()));
    }
    return const {};
  }
}
