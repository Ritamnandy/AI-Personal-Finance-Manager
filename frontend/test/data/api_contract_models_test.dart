import 'package:frontend/data/models/budget_model.dart';
import 'package:frontend/data/models/transaction_model.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('frontend API contract models', () {
    test('transaction payload uses backend field names and date format', () {
      final tx = TransactionModel(
        id: '',
        accountId: '11111111-1111-4111-8111-111111111111',
        amount: 25.5,
        type: TransactionType.expense,
        categoryId: '22222222-2222-4222-8222-222222222222',
        categoryName: 'Food',
        description: 'Coffee',
        date: DateTime(2026, 12, 11, 17, 45),
      );

      expect(tx.toPayload(), {
        'accountId': '11111111-1111-4111-8111-111111111111',
        'amount': '25.50',
        'type': 'EXPENSE',
        'categoryId': '22222222-2222-4222-8222-222222222222',
        'description': 'Coffee',
        'date': '2026-12-11',
      });
    });

    test('transaction filters use server-supported query names', () {
      final query = TransactionFilterParams(
        startDate: DateTime(2026, 12, 1, 12),
        endDate: DateTime(2026, 12, 31, 23),
      ).toQueryParameters();

      expect(query['from'], '2026-12-01');
      expect(query['to'], '2026-12-31');
      expect(query.containsKey('startDate'), isFalse);
      expect(query.containsKey('search'), isFalse);
    });

    test('budget payload matches server create/update schema', () {
      final budget = BudgetModel(
        id: '',
        categoryId: '22222222-2222-4222-8222-222222222222',
        categoryName: 'Food',
        limitAmount: 1000,
        spentAmount: 0,
        remainingAmount: 1000,
        month: 12,
        year: 2026,
        status: BudgetStatus.onTrack,
      );

      expect(budget.toPayload(), {
        'categoryId': '22222222-2222-4222-8222-222222222222',
        'amount': '1000.00',
        'period': 'MONTHLY',
        'startDate': '2026-12-01',
        'endDate': '2026-12-31',
        'alertThreshold': 80,
      });
    });

    test('budget decoder reads summary fields from backend response', () {
      final budget = BudgetModel.fromJson({
        'id': 'budget-1',
        'categoryId': '22222222-2222-4222-8222-222222222222',
        'category': {'name': 'Food'},
        'amount': '1000.00',
        'startDate': '2026-12-01T00:00:00.000Z',
        'endDate': '2026-12-31T00:00:00.000Z',
        'spent': '250.00',
        'remaining': '750.00',
        'percentUsed': '25',
      });

      expect(budget.month, 12);
      expect(budget.year, 2026);
      expect(budget.limitAmount, 1000);
      expect(budget.spentAmount, 250);
      expect(budget.remainingAmount, 750);
    });
  });
}
