import 'api_exceptions.dart';
import 'api_error_logger.dart';

/// Standard envelope parser for backend REST responses.
///
/// Expected contract:
/// ```json
/// {
///   "success": true,
///   "message": "Optional message",
///   "data": { ... }
/// }
/// ```
/// Also gracefully supports direct JSON objects if `data` is not wrapped.
class ApiResponse<T> {
  const ApiResponse({required this.success, required this.data, this.message});

  final bool success;
  final T data;
  final String? message;

  static ApiResponse<T> parse<T>(
    dynamic raw,
    T Function(dynamic json) decoder,
  ) {
    if (raw is! Map<String, dynamic>) {
      ApiErrorLogger.log(
        const ParseException(),
        stackTrace: StackTrace.current,
      );
      throw const ParseException();
    }

    final hasEnvelope = raw.containsKey('success') || raw.containsKey('data');
    if (hasEnvelope) {
      final success = raw['success'] as bool? ?? true;
      final message = raw['message'] as String?;
      if (!success) {
        ApiErrorLogger.log(
          BadRequestException(
            message: message ?? 'Request could not be completed.',
          ),
          stackTrace: StackTrace.current,
        );
        throw BadRequestException(
          message: message ?? 'Request could not be completed.',
        );
      }
      final payload = raw.containsKey('data') ? raw['data'] : raw;
      try {
        return ApiResponse<T>(
          success: success,
          data: decoder(payload),
          message: message,
        );
      } catch (e) {
        if (e is ApiException) rethrow;
        ApiErrorLogger.log(e, stackTrace: StackTrace.current);
        throw const ParseException();
      }
    }

    try {
      return ApiResponse<T>(success: true, data: decoder(raw));
    } catch (e) {
      if (e is ApiException) rethrow;
      ApiErrorLogger.log(e, stackTrace: StackTrace.current);
      throw const ParseException();
    }
  }
}

/// Paginated list response wrapper.
class PaginatedResponse<T> {
  const PaginatedResponse({
    required this.items,
    required this.page,
    required this.limit,
    required this.total,
    required this.hasMore,
  });

  final List<T> items;
  final int page;
  final int limit;
  final int total;
  final bool hasMore;

  factory PaginatedResponse.fromJson(
    dynamic raw,
    T Function(Map<String, dynamic> item) itemDecoder, {
    String itemsKey = 'items',
    Map<String, dynamic>? metadata,
  }) {
    if (raw is List) {
      final parsed = raw
          .whereType<Map<String, dynamic>>()
          .map(itemDecoder)
          .toList();
      final meta = metadata ?? const <String, dynamic>{};
      final page = (meta['page'] as num?)?.toInt() ?? 1;
      final limit = (meta['limit'] as num?)?.toInt() ?? parsed.length;
      final total = (meta['total'] as num?)?.toInt() ?? parsed.length;
      final totalPages = (meta['totalPages'] as num?)?.toInt();
      return PaginatedResponse<T>(
        items: parsed,
        page: page,
        limit: limit,
        total: total,
        hasMore:
            (meta['hasMore'] as bool?) ??
            (meta['hasNextPage'] as bool?) ??
            (totalPages != null ? page < totalPages : page * limit < total),
      );
    }

    if (raw is! Map<String, dynamic>) {
      throw const ParseException();
    }

    final rawList =
        raw[itemsKey] ??
        raw['transactions'] ??
        raw['budgets'] ??
        raw['categories'] ??
        raw['conversations'] ??
        raw['messages'] ??
        raw['reports'] ??
        raw['data'];

    if (rawList is! List) {
      throw const ParseException();
    }

    final items = rawList
        .whereType<Map<String, dynamic>>()
        .map(itemDecoder)
        .toList();

    final pagination = raw['pagination'] as Map<String, dynamic>? ?? raw;
    final page = (pagination['page'] as num?)?.toInt() ?? 1;
    final limit = (pagination['limit'] as num?)?.toInt() ?? items.length;
    final total = (pagination['total'] as num?)?.toInt() ?? items.length;
    final totalPages = (pagination['totalPages'] as num?)?.toInt();
    final hasMore =
        (pagination['hasMore'] as bool?) ??
        (pagination['hasNextPage'] as bool?) ??
        (totalPages != null ? page < totalPages : (page * limit) < total);

    return PaginatedResponse<T>(
      items: items,
      page: page,
      limit: limit,
      total: total,
      hasMore: hasMore,
    );
  }
}
