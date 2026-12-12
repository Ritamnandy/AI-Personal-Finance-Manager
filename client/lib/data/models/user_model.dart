import '../../../core/network/token_manager.dart';

class UserModel {
  const UserModel({
    required this.id,
    required this.name,
    required this.email,
    this.avatarUrl,
    this.currency = 'INR',
    this.emailVerified = true,
    this.createdAt,
  });

  final String id;
  final String name;
  final String email;
  final String? avatarUrl;
  final String currency;
  final bool emailVerified;
  final DateTime? createdAt;

  String get initials {
    final parts = name.trim().split(RegExp(r'\s+'));
    if (parts.isEmpty || parts.first.isEmpty) return 'U';
    if (parts.length == 1) return parts.first[0].toUpperCase();
    return '${parts.first[0]}${parts.last[0]}'.toUpperCase();
  }

  UserModel copyWith({
    String? id,
    String? name,
    String? email,
    String? avatarUrl,
    String? currency,
    bool? emailVerified,
    DateTime? createdAt,
  }) => UserModel(
    id: id ?? this.id,
    name: name ?? this.name,
    email: email ?? this.email,
    avatarUrl: avatarUrl ?? this.avatarUrl,
    currency: currency ?? this.currency,
    emailVerified: emailVerified ?? this.emailVerified,
    createdAt: createdAt ?? this.createdAt,
  );

  factory UserModel.fromJson(Map<String, dynamic> json) => UserModel(
    id: (json['id'] ?? json['_id'] ?? '').toString(),
    name: (json['name'] ?? json['fullName'] ?? 'FinPilot User').toString(),
    email: (json['email'] ?? '').toString(),
    avatarUrl: json['avatarUrl'] as String? ?? json['avatar'] as String?,
    currency: (json['currency'] ?? 'INR').toString(),
    emailVerified: json['emailVerified'] as bool? ?? true,
    createdAt: json['createdAt'] != null
        ? DateTime.tryParse(json['createdAt'].toString())
        : null,
  );

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'email': email,
    if (avatarUrl != null) 'avatarUrl': avatarUrl,
    'currency': currency,
    'emailVerified': emailVerified,
  };
}

class AuthSessionResult {
  const AuthSessionResult({
    required this.user,
    required this.tokens,
    this.requiresEmailVerification = false,
  });

  final UserModel user;
  final TokenPair tokens;
  final bool requiresEmailVerification;

  factory AuthSessionResult.fromJson(Map<String, dynamic> json) {
    final userJson = json['user'] is Map<String, dynamic>
        ? json['user'] as Map<String, dynamic>
        : json;
    return AuthSessionResult(
      user: UserModel.fromJson(userJson),
      tokens: TokenPair.fromDynamic(json),
      requiresEmailVerification:
          json['requiresEmailVerification'] as bool? ?? false,
    );
  }
}
