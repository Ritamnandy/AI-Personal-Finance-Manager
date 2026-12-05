import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../core/theme/app_colors.dart';
import '../../../data/models/transaction_model.dart';
import '../../../providers/category_provider.dart';
import '../../../providers/transaction_provider.dart';
import '../../../shared/widgets/tactile_button.dart';

Future<void> showTransactionFormSheet(
  BuildContext context, {
  TransactionModel? existing,
  TransactionType initialType = TransactionType.expense,
}) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (_) => TransactionFormSheet(
      existing: existing,
      initialType: existing?.type ?? initialType,
    ),
  );
}

class TransactionFormSheet extends StatefulWidget {
  const TransactionFormSheet({
    super.key,
    this.existing,
    this.initialType = TransactionType.expense,
  });

  final TransactionModel? existing;
  final TransactionType initialType;

  @override
  State<TransactionFormSheet> createState() => _TransactionFormSheetState();
}

class _TransactionFormSheetState extends State<TransactionFormSheet> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _amountController;
  late final TextEditingController _descController;
  late final TextEditingController _accountController;

  late TransactionType _type;
  late String _categoryName;
  late String _categoryId;
  late DateTime _date;

  static const _fallbackCategories = [
    'Food & Dining',
    'Transport',
    'Shopping',
    'Bills & Utilities',
    'Health',
    'Salary',
    'Freelance',
    'Investment',
  ];

  @override
  void initState() {
    super.initState();
    final e = widget.existing;
    _type = widget.initialType;
    _amountController = TextEditingController(
      text: e != null ? e.amount.toStringAsFixed(2) : '',
    );
    _descController = TextEditingController(text: e?.description ?? '');
    _accountController = TextEditingController(
      text: e?.account ?? 'Main Wallet',
    );
    _categoryName =
        e?.categoryName ??
        (_type == TransactionType.income ? 'Salary' : 'Food & Dining');
    _categoryId = e?.categoryId ?? _categoryName;
    _date = e?.date ?? DateTime.now();

    WidgetsBinding.instance.addPostFrameCallback((_) {
      final catProvider = context.read<CategoryProvider>();
      if (catProvider.categories.isEmpty && !catProvider.isLoading) {
        catProvider.loadCategories();
      }
    });
  }

  @override
  void dispose() {
    _amountController.dispose();
    _descController.dispose();
    _accountController.dispose();
    super.dispose();
  }

  Future<void> _pickDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _date,
      firstDate: DateTime(2020),
      lastDate: DateTime.now().add(const Duration(days: 365)),
    );
    if (picked != null) {
      setState(() => _date = picked);
    }
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    final provider = context.read<TransactionProvider>();
    final amount = double.parse(_amountController.text.trim());
    final model = TransactionModel(
      id: widget.existing?.id ?? '',
      amount: amount,
      type: _type,
      categoryId: _categoryId,
      categoryName: _categoryName,
      description: _descController.text.trim(),
      date: _date,
      account: _accountController.text.trim().isEmpty
          ? 'Main Wallet'
          : _accountController.text.trim(),
    );

    final ok = widget.existing != null
        ? await provider.updateTransaction(widget.existing!.id, model)
        : await provider.createTransaction(model);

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
    final txProvider = context.watch<TransactionProvider>();
    final categories = context.watch<CategoryProvider>().categories;
    final categoryNames = categories.isNotEmpty
        ? categories.map((c) => c.name).toSet().toList()
        : _fallbackCategories;
    if (!categoryNames.contains(_categoryName)) {
      categoryNames.insert(0, _categoryName);
    }

    return Padding(
      padding: EdgeInsets.only(
        left: 20,
        right: 20,
        top: 16,
        bottom: MediaQuery.of(context).viewInsets.bottom + 24,
      ),
      child: SingleChildScrollView(
        child: Form(
          key: _formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: Theme.of(context).dividerColor,
                    borderRadius: BorderRadius.circular(999),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Text(
                widget.existing != null
                    ? 'Edit Transaction'
                    : 'Add Transaction',
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 14),
              SegmentedButton<TransactionType>(
                segments: const [
                  ButtonSegment(
                    value: TransactionType.expense,
                    label: Text('Expense'),
                    icon: Icon(Icons.arrow_upward_rounded, size: 16),
                  ),
                  ButtonSegment(
                    value: TransactionType.income,
                    label: Text('Income'),
                    icon: Icon(Icons.arrow_downward_rounded, size: 16),
                  ),
                  ButtonSegment(
                    value: TransactionType.transfer,
                    label: Text('Transfer'),
                    icon: Icon(Icons.swap_horiz_rounded, size: 16),
                  ),
                ],
                selected: {_type},
                onSelectionChanged: (set) => setState(() => _type = set.first),
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _amountController,
                keyboardType: const TextInputType.numberWithOptions(
                  decimal: true,
                ),
                decoration: const InputDecoration(
                  labelText: 'Amount (₹)',
                  prefixIcon: Icon(Icons.currency_rupee_rounded),
                ),
                validator: (v) {
                  final parsed = double.tryParse(v?.trim() ?? '');
                  if (parsed == null || parsed <= 0) {
                    return 'Enter a valid amount greater than 0';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                initialValue: _categoryName,
                decoration: const InputDecoration(
                  labelText: 'Category',
                  prefixIcon: Icon(Icons.category_outlined),
                ),
                items: categoryNames
                    .map(
                      (name) =>
                          DropdownMenuItem(value: name, child: Text(name)),
                    )
                    .toList(),
                onChanged: (value) {
                  if (value == null) return;
                  final matched = categories.where((c) => c.name == value);
                  setState(() {
                    _categoryName = value;
                    _categoryId = matched.isNotEmpty ? matched.first.id : value;
                  });
                },
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _descController,
                decoration: const InputDecoration(
                  labelText: 'Description / Merchant',
                  prefixIcon: Icon(Icons.notes_rounded),
                ),
                validator: (v) => (v == null || v.trim().isEmpty)
                    ? 'Please enter a short description'
                    : null,
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: TextFormField(
                      controller: _accountController,
                      decoration: const InputDecoration(
                        labelText: 'Account',
                        prefixIcon: Icon(Icons.account_balance_wallet_outlined),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: InkWell(
                      onTap: _pickDate,
                      child: InputDecorator(
                        decoration: const InputDecoration(
                          labelText: 'Date',
                          prefixIcon: Icon(Icons.calendar_today_rounded),
                        ),
                        child: Text(DateFormat.yMMMd().format(_date)),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),
              TactileButton(
                label: widget.existing != null ? 'Update' : 'Save Transaction',
                isLoading: txProvider.isMutating,
                gradient: _type == TransactionType.income
                    ? const LinearGradient(
                        colors: [Color(0xFF059669), Color(0xFF10B981)],
                      )
                    : AppColors.aiGradient,
                onPressed: _save,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
