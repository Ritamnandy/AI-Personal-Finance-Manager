import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../core/theme/app_colors.dart';
import '../../../data/models/budget_model.dart';
import '../../../providers/budget_provider.dart';
import '../../../providers/category_provider.dart';
import '../../../shared/widgets/tactile_button.dart';

Future<void> showBudgetFormSheet(
  BuildContext context, {
  BudgetModel? existing,
}) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (_) => BudgetFormSheet(existing: existing),
  );
}

class BudgetFormSheet extends StatefulWidget {
  const BudgetFormSheet({super.key, this.existing});

  final BudgetModel? existing;

  @override
  State<BudgetFormSheet> createState() => _BudgetFormSheetState();
}

class _BudgetFormSheetState extends State<BudgetFormSheet> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _limitController;
  late String _categoryName;
  late String _categoryId;

  static const _fallbackCategories = [
    'Food & Dining',
    'Transport',
    'Shopping',
    'Bills & Utilities',
    'Entertainment',
    'Health',
  ];

  @override
  void initState() {
    super.initState();
    final e = widget.existing;
    _limitController = TextEditingController(
      text: e != null ? e.limitAmount.toStringAsFixed(0) : '',
    );
    _categoryName = e?.categoryName ?? 'Food & Dining';
    _categoryId = e?.categoryId ?? _categoryName;
  }

  @override
  void dispose() {
    _limitController.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    final provider = context.read<BudgetProvider>();
    final limit = double.parse(_limitController.text.trim());
    final model = BudgetModel(
      id: widget.existing?.id ?? '',
      categoryId: _categoryId,
      categoryName: _categoryName,
      limitAmount: limit,
      spentAmount: widget.existing?.spentAmount ?? 0,
      remainingAmount: widget.existing != null
          ? limit - widget.existing!.spentAmount
          : limit,
      month: widget.existing?.month ?? provider.selectedMonth,
      year: widget.existing?.year ?? provider.selectedYear,
      status: widget.existing?.status ?? BudgetStatus.onTrack,
    );

    final ok = widget.existing != null
        ? await provider.updateBudget(widget.existing!.id, model)
        : await provider.createBudget(model);

    if (!mounted) return;
    if (ok) {
      Navigator.of(context).pop();
    } else if (provider.error != null) {
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(provider.error!)));
    }
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<BudgetProvider>();
    final categories = context.watch<CategoryProvider>().categories;
    final names = categories.isNotEmpty
        ? categories.map((c) => c.name).toSet().toList()
        : _fallbackCategories;
    if (!names.contains(_categoryName)) names.insert(0, _categoryName);

    return Padding(
      padding: EdgeInsets.only(
        left: 20,
        right: 20,
        top: 16,
        bottom: MediaQuery.of(context).viewInsets.bottom + 24,
      ),
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              widget.existing != null ? 'Edit Budget' : 'Create Budget',
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 16),
            DropdownButtonFormField<String>(
              initialValue: _categoryName,
              decoration: const InputDecoration(
                labelText: 'Category',
                prefixIcon: Icon(Icons.category_outlined),
              ),
              items: names
                  .map((n) => DropdownMenuItem(value: n, child: Text(n)))
                  .toList(),
              onChanged: widget.existing != null
                  ? null
                  : (v) {
                      if (v == null) return;
                      final match = categories.where((c) => c.name == v);
                      setState(() {
                        _categoryName = v;
                        _categoryId = match.isNotEmpty ? match.first.id : v;
                      });
                    },
            ),
            const SizedBox(height: 14),
            TextFormField(
              controller: _limitController,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(
                labelText: 'Monthly Limit (₹)',
                prefixIcon: Icon(Icons.currency_rupee_rounded),
              ),
              validator: (v) {
                final val = double.tryParse(v?.trim() ?? '');
                if (val == null || val <= 0) {
                  return 'Enter a valid monthly budget limit';
                }
                return null;
              },
            ),
            const SizedBox(height: 20),
            TactileButton(
              label: widget.existing != null ? 'Update Budget' : 'Save Budget',
              isLoading: provider.isMutating,
              gradient: AppColors.aiGradient,
              onPressed: _save,
            ),
          ],
        ),
      ),
    );
  }
}
