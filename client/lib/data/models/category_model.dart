class CategoryModel {
  const CategoryModel({
    required this.id,
    required this.name,
    required this.type,
    this.icon = 'category',
    this.colorHex = '#6352E8',
    this.isCustom = false,
  });

  final String id;
  final String name;
  final String type; // INCOME or EXPENSE
  final String icon;
  final String colorHex;
  final bool isCustom;

  factory CategoryModel.fromJson(Map<String, dynamic> json) => CategoryModel(
    id: (json['id'] ?? '').toString(),
    name: (json['name'] ?? 'Other').toString(),
    type: (json['type'] ?? 'EXPENSE').toString().toUpperCase(),
    icon: (json['icon'] ?? 'category').toString(),
    colorHex: (json['color'] ?? json['colorHex'] ?? '#6352E8').toString(),
    isCustom: json['isCustom'] as bool? ?? false,
  );

  Map<String, dynamic> toPayload() => {
    'name': name,
    'type': type,
    'icon': icon,
    'color': colorHex,
  };
}
