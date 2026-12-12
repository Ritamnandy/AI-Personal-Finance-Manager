import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/theme/app_colors.dart';
import '../../data/models/transaction_model.dart';
import '../../providers/category_provider.dart';
import '../../providers/transaction_provider.dart';
import '../../shared/widgets/state_views.dart';
import 'widgets/transaction_form_sheet.dart';
import 'widgets/transaction_tile.dart';

class TransactionsScreen extends StatefulWidget {
  const TransactionsScreen({super.key});

  @override
  State<TransactionsScreen> createState() => _TransactionsScreenState();
}

class _TransactionsScreenState extends State<TransactionsScreen> {
  late final TextEditingController _searchController;
  final ScrollController _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    final txProvider = context.read<TransactionProvider>();
    _searchController = TextEditingController(text: txProvider.searchQuery);
    _scrollController.addListener(_onScroll);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (txProvider.items.isEmpty && !txProvider.isLoading) {
        txProvider.loadTransactions(refresh: true);
      }
      final catProvider = context.read<CategoryProvider>();
      if (catProvider.categories.isEmpty && !catProvider.isLoading) {
        catProvider.loadCategories();
      }
    });
  }

  void _onScroll() {
    if (_scrollController.position.pixels >=
        _scrollController.position.maxScrollExtent - 180) {
      context.read<TransactionProvider>().loadTransactions(refresh: false);
    }
  }

  @override
  void dispose() {
    _searchController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  Future<void> _pickDateRange(TransactionProvider provider) async {
    final picked = await showDateRangePicker(
      context: context,
      firstDate: DateTime(2020),
      lastDate: DateTime.now().add(const Duration(days: 365)),
      initialDateRange: provider.dateRange,
    );
    if (picked != null) {
      provider.setDateRange(picked);
    }
  }

  Future<void> _confirmDelete(
    TransactionProvider provider,
    TransactionModel tx,
  ) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Transaction'),
        content: Text(
          'Delete "${tx.description.isNotEmpty ? tx.description : tx.categoryName}"?',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            child: Text(
              'Delete',
              style: TextStyle(
                color: AppColors.expense(Theme.of(ctx).brightness),
              ),
            ),
          ),
        ],
      ),
    );
    if (confirmed == true) {
      final ok = await provider.deleteTransaction(tx.id);
      if (mounted && !ok && provider.error != null) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(provider.error!)));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final txProvider = context.watch<TransactionProvider>();
    final categories = context.watch<CategoryProvider>().categories;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Transactions'),
        actions: [
          IconButton(
            tooltip: 'Filter by date range',
            onPressed: () => _pickDateRange(txProvider),
            icon: Icon(
              Icons.date_range_rounded,
              color: txProvider.dateRange != null ? AppColors.primary : null,
            ),
          ),
          IconButton(
            tooltip: 'Add transaction',
            onPressed: () => showTransactionFormSheet(context),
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
              padding: const EdgeInsets.fromLTRB(20, 4, 20, 8),
              child: TextField(
                controller: _searchController,
                onChanged: txProvider.setSearchQuery,
                decoration: InputDecoration(
                  hintText: 'Search merchant, category, notes...',
                  prefixIcon: const Icon(Icons.search_rounded),
                  suffixIcon: txProvider.searchQuery.isNotEmpty
                      ? IconButton(
                          icon: const Icon(Icons.clear_rounded),
                          onPressed: () {
                            _searchController.clear();
                            txProvider.setSearchQuery('');
                          },
                        )
                      : null,
                ),
              ),
            ),
            SizedBox(
              height: 44,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 20),
                children: [
                  _FilterChip(
                    label: 'All',
                    selected: txProvider.typeFilter == null,
                    onTap: () => txProvider.setTypeFilter(null),
                  ),
                  const SizedBox(width: 8),
                  _FilterChip(
                    label: 'Income',
                    selected: txProvider.typeFilter == TransactionType.income,
                    onTap: () =>
                        txProvider.setTypeFilter(TransactionType.income),
                  ),
                  const SizedBox(width: 8),
                  _FilterChip(
                    label: 'Expense',
                    selected: txProvider.typeFilter == TransactionType.expense,
                    onTap: () =>
                        txProvider.setTypeFilter(TransactionType.expense),
                  ),
                  if (txProvider.dateRange != null) ...[
                    const SizedBox(width: 8),
                    ActionChip(
                      label: const Text('Clear Dates'),
                      onPressed: () => txProvider.setDateRange(null),
                    ),
                  ],
                  if (categories.isNotEmpty) ...[
                    const SizedBox(width: 8),
                    ...categories.map(
                      (c) => Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: _FilterChip(
                          label: c.name,
                          selected: txProvider.categoryIdFilter == c.id,
                          onTap: () => txProvider.setCategoryFilter(
                            txProvider.categoryIdFilter == c.id ? null : c.id,
                          ),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 8),
            Expanded(
              child: RefreshIndicator(
                onRefresh: () => txProvider.loadTransactions(refresh: true),
                child: _buildList(txProvider),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildList(TransactionProvider txProvider) {
    if (txProvider.isLoading && txProvider.items.isEmpty) {
      return ListView(
        padding: const EdgeInsets.all(20),
        children: const [
          SkeletonBox(height: 76),
          SizedBox(height: 12),
          SkeletonBox(height: 76),
          SizedBox(height: 12),
          SkeletonBox(height: 76),
        ],
      );
    }

    if (txProvider.error != null && txProvider.items.isEmpty) {
      return ListView(
        children: [
          StateMessageView(
            icon: Icons.cloud_off_rounded,
            title: 'Could not load transactions',
            message: txProvider.error!,
            actionLabel: 'Retry',
            onAction: () => txProvider.loadTransactions(refresh: true),
            isError: true,
          ),
        ],
      );
    }

    if (txProvider.items.isEmpty) {
      return ListView(
        children: [
          StateMessageView(
            icon: Icons.receipt_long_rounded,
            title: 'No transactions found',
            message:
                'Try clearing your filters or add a new income or expense.',
            actionLabel: 'Add Transaction',
            onAction: () => showTransactionFormSheet(context),
          ),
        ],
      );
    }

    final items = txProvider.items;
    return ListView.builder(
      controller: _scrollController,
      padding: const EdgeInsets.fromLTRB(20, 6, 20, 100),
      itemCount: items.length + (txProvider.isLoadingMore ? 1 : 0),
      itemBuilder: (context, index) {
        if (index >= items.length) {
          return const Padding(
            padding: EdgeInsets.symmetric(vertical: 16),
            child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
          );
        }

        final tx = items[index];
        final monthHeader = DateFormat.yMMMM().format(tx.date);
        final showHeader =
            index == 0 ||
            DateFormat.yMMMM().format(items[index - 1].date) != monthHeader;

        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (showHeader)
              Padding(
                padding: const EdgeInsets.only(top: 10, bottom: 8),
                child: Text(
                  monthHeader,
                  style: Theme.of(context).textTheme.labelLarge
                      ?.copyWith(color: Theme.of(context).hintColor),
                ),
              ),
            TransactionTile(
              transaction: tx,
              onTap: () => showTransactionFormSheet(context, existing: tx),
              onDelete: () => _confirmDelete(txProvider, tx),
            ),
          ],
        );
      },
    );
  }
}

class _FilterChip extends StatelessWidget {
  const _FilterChip({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => ChoiceChip(
    label: Text(label),
    selected: selected,
    onSelected: (_) => onTap(),
    selectedColor: AppColors.primary.withValues(alpha: 0.16),
    labelStyle: TextStyle(
      color: selected ? AppColors.primary : null,
      fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
    ),
  );
}
