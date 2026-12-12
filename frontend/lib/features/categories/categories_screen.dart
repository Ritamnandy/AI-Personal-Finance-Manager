import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/theme/app_colors.dart';
import '../../data/models/category_model.dart';
import '../../providers/category_provider.dart';
import '../../shared/widgets/skeuo_card.dart';
import '../../shared/widgets/state_views.dart';
import '../../shared/widgets/tactile_button.dart';

class CategoriesScreen extends StatefulWidget {
  const CategoriesScreen({super.key});

  @override
  State<CategoriesScreen> createState() => _CategoriesScreenState();
}

class _CategoriesScreenState extends State<CategoriesScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final provider = context.read<CategoryProvider>();
      if (provider.categories.isEmpty && !provider.isLoading) {
        provider.loadCategories();
      }
    });
  }

  Future<void> _showCreateCategoryDialog() async {
    final nameController = TextEditingController();
    String type = 'EXPENSE';

    final created = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => AlertDialog(
          title: const Text('New Category'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: nameController,
                decoration: const InputDecoration(labelText: 'Category Name'),
              ),
              const SizedBox(height: 12),
              SegmentedButton<String>(
                segments: const [
                  ButtonSegment(value: 'EXPENSE', label: Text('Expense')),
                  ButtonSegment(value: 'INCOME', label: Text('Income')),
                ],
                selected: {type},
                onSelectionChanged: (s) => setModalState(() => type = s.first),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(false),
              child: const Text('Cancel'),
            ),
            SizedBox(
              width: 100,
              child: TactileButton(
                label: 'Create',
                height: 40,
                onPressed: () async {
                  final name = nameController.text.trim();
                  if (name.isEmpty) return;
                  final ok = await context
                      .read<CategoryProvider>()
                      .createCategory(
                        CategoryModel(
                          id: '',
                          name: name,
                          type: type,
                          isCustom: true,
                        ),
                      );
                  if (ctx.mounted) Navigator.of(ctx).pop(ok);
                },
              ),
            ),
          ],
        ),
      ),
    );
    nameController.dispose();
    if (created == true && mounted) {
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text('Category created')));
    }
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<CategoryProvider>();
    final brightness = Theme.of(context).brightness;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Categories'),
        actions: [
          IconButton(
            onPressed: _showCreateCategoryDialog,
            icon: const Icon(
              Icons.add_circle_rounded,
              color: AppColors.primary,
            ),
          ),
        ],
      ),
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 4, 20, 12),
              child: TextField(
                onChanged: provider.setSearch,
                decoration: const InputDecoration(
                  hintText: 'Search categories...',
                  prefixIcon: Icon(Icons.search_rounded),
                ),
              ),
            ),
            Expanded(
              child: RefreshIndicator(
                onRefresh: provider.loadCategories,
                child: provider.isLoading && provider.categories.isEmpty
                    ? ListView(
                        padding: const EdgeInsets.all(20),
                        children: const [
                          SkeletonBox(height: 64),
                          SizedBox(height: 10),
                          SkeletonBox(height: 64),
                        ],
                      )
                    : provider.error != null && provider.categories.isEmpty
                    ? ListView(
                        children: [
                          StateMessageView(
                            icon: Icons.cloud_off_rounded,
                            title: 'Unable to load categories',
                            message: provider.error!,
                            actionLabel: 'Retry',
                            onAction: provider.loadCategories,
                            isError: true,
                          ),
                        ],
                      )
                    : provider.categories.isEmpty
                    ? ListView(
                        children: [
                          StateMessageView(
                            icon: Icons.category_outlined,
                            title: 'No categories yet',
                            message:
                                'Create custom income or expense categories.',
                            actionLabel: 'Add Category',
                            onAction: _showCreateCategoryDialog,
                          ),
                        ],
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 20,
                          vertical: 4,
                        ),
                        itemCount: provider.categories.length,
                        itemBuilder: (_, index) {
                          final cat = provider.categories[index];
                          final isIncome = cat.type == 'INCOME';
                          final accent = isIncome
                              ? AppColors.income(brightness)
                              : AppColors.expense(brightness);
                          return SkeuoCard(
                            margin: const EdgeInsets.only(bottom: 10),
                            padding: const EdgeInsets.symmetric(
                              horizontal: 14,
                              vertical: 12,
                            ),
                            child: Row(
                              children: [
                                Container(
                                  width: 40,
                                  height: 40,
                                  decoration: BoxDecoration(
                                    color: accent.withValues(alpha: 0.14),
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  child: Icon(
                                    Icons.label_rounded,
                                    color: accent,
                                  ),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        cat.name,
                                        style: Theme.of(context)
                                            .textTheme
                                            .titleMedium,
                                      ),
                                      Text(
                                        cat.type,
                                        style: Theme.of(context)
                                            .textTheme
                                            .labelSmall,
                                      ),
                                    ],
                                  ),
                                ),
                                if (cat.isCustom)
                                  IconButton(
                                    icon: const Icon(
                                      Icons.delete_outline_rounded,
                                    ),
                                    onPressed: () =>
                                        provider.deleteCategory(cat.id),
                                  ),
                              ],
                            ),
                          );
                        },
                      ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
