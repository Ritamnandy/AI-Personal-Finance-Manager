enum TransactionType {
  income,
  expense,
  transfer;

  static TransactionType fromString(String? value) =>
      switch (value?.toUpperCase()) {
        'INCOME' => TransactionType.income,
        'TRANSFER' => TransactionType.transfer,
        _ => TransactionType.expense,
      };

  String get apiValue => name.toUpperCase();
}

class TransactionModel {
  const TransactionModel({
    required this.id,
    required this.amount,
    required this.type,
    required this.categoryId,
    required this.categoryName,
    required this.description,
    required this.date,
    this.account = 'Main Wallet',
    this.notes,
  });

  final String id;
  final double amount;
  final TransactionType type;
  final String categoryId;
  final String categoryName;
  final String description;
  final DateTime date;
  final String account;
  final String? notes;

  bool get isIncome => type == TransactionType.income;
  bool get isExpense => type == TransactionType.expense;

  TransactionModel copyWith({
    String? id,
    double? amount,
    TransactionType? type,
    String? categoryId,
    String? categoryName,
    String? description,
    DateTime? date,
    String? account,
    String? notes,
  }) => TransactionModel(
    id: id ?? this.id,
    amount: amount ?? this.amount,
    type: type ?? this.type,
    categoryId: categoryId ?? this.categoryId,
    categoryName: categoryName ?? this.categoryName,
    description: description ?? this.description,
    date: date ?? this.date,
    account: account ?? this.account,
    notes: notes ?? this.notes,
  );

  factory TransactionModel.fromJson(Map<String, dynamic> json) {
    final categoryObj = json['category'];
    final categoryName = categoryObj is Map<String, dynamic>
        ? (categoryObj['name'] ?? 'General').toString()
        : (json['categoryName'] ?? json['category'] ?? 'General').toString();
    final categoryId = categoryObj is Map<String, dynamic>
        ? (categoryObj['id'] ?? '').toString()
        : (json['categoryId'] ?? categoryName).toString();

    return TransactionModel(
      id: (json['id'] ?? '').toString(),
      amount: _parseDouble(json['amount']),
      type: TransactionType.fromString(json['type']?.toString()),
      categoryId: categoryId,
      categoryName: categoryName,
      description: (json['description'] ?? json['title'] ?? '').toString(),
      date:
          DateTime.tryParse(
            (json['date'] ?? json['createdAt'] ?? '').toString(),
          ) ??
          DateTime.now(),
      account: (json['account'] ?? 'Main Wallet').toString(),
      notes: json['notes'] as String?,
    );
  }

  Map<String, dynamic> toPayload() => {
    'amount': amount,
    'type': type.apiValue,
    'categoryId': categoryId,
    'category': categoryName,
    'description': description,
    'date': date.toIso8601String(),
    'account': account,
    if (notes != null && notes!.isNotEmpty) 'notes': notes,
  };
}

class TransactionFilterParams {
  const TransactionFilterParams({
    this.page = 1,
    this.limit = 20,
    this.type,
    this.categoryId,
    this.search,
    this.startDate,
    this.endDate,
  });

  final int page;
  final int limit;
  final TransactionType? type;
  final String? categoryId;
  final String? search;
  final DateTime? startDate;
  final DateTime? endDate;

  Map<String, dynamic> toQueryParameters() => {
    'page': page,
    'limit': limit,
    if (type != null) 'type': type!.apiValue,
    if (categoryId != null && categoryId!.isNotEmpty) 'categoryId': categoryId,
    if (search != null && search!.trim().isNotEmpty) 'search': search!.trim(),
    if (startDate != null) 'startDate': startDate!.toIso8601String(),
    if (endDate != null) 'endDate': endDate!.toIso8601String(),
  };
}

double _parseDouble(dynamic value) {
  if (value is num) return value.toDouble();
  if (value is String) return double.tryParse(value) ?? 0.0;
  return 0.0;
}
