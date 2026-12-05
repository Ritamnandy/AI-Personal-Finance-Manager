import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/utils/currency_formatter.dart';
import '../../../data/models/transaction_model.dart';
import '../../../shared/widgets/skeuo_card.dart';

class TransactionTile extends StatelessWidget {
  const TransactionTile({
    super.key,
    required this.transaction,
    this.onTap,
    this.onDelete,
  });

  final TransactionModel transaction;
  final VoidCallback? onTap;
  final VoidCallback? onDelete;

  @override
  Widget build(BuildContext context) {
    final brightness = Theme.of(context).brightness;
    final isIncome = transaction.isIncome;
    final accent = isIncome
        ? AppColors.income(brightness)
        : (transaction.type == TransactionType.transfer
              ? AppColors.info
              : AppColors.expense(brightness));
    final softBg = isIncome
        ? AppColors.incomeSoft(brightness)
        : (transaction.type == TransactionType.transfer
              ? AppColors.info.withValues(alpha: 0.14)
              : AppColors.expenseSoft(brightness));

    final icon = switch (transaction.type) {
      TransactionType.income => Icons.arrow_downward_rounded,
      TransactionType.expense => Icons.arrow_upward_rounded,
      TransactionType.transfer => Icons.swap_horiz_rounded,
    };

    return SkeuoCard(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      margin: const EdgeInsets.only(bottom: 10),
      onTap: onTap,
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: softBg,
              borderRadius: BorderRadius.circular(14),
            ),
            child: Icon(icon, color: accent, size: 22),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  transaction.description.isNotEmpty
                      ? transaction.description
                      : transaction.categoryName,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                const SizedBox(height: 3),
                Text(
                  '${transaction.categoryName} • ${DateFormat.MMMd().format(transaction.date)}',
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
              ],
            ),
          ),
          const SizedBox(width: 10),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                '${isIncome ? '+' : '-'}${money(transaction.amount)}',
                style: Theme.of(context).textTheme.titleMedium
                    ?.copyWith(color: accent, fontWeight: FontWeight.w800),
              ),
              Text(
                transaction.account,
                style: Theme.of(context).textTheme.labelSmall,
              ),
            ],
          ),
          if (onDelete != null) ...[
            const SizedBox(width: 4),
            IconButton(
              icon: Icon(
                Icons.delete_outline_rounded,
                size: 20,
                color: Theme.of(context).hintColor,
              ),
              onPressed: onDelete,
              tooltip: 'Delete transaction',
            ),
          ],
        ],
      ),
    );
  }
}
