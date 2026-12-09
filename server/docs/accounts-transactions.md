# Accounts and transactions API

The modules follow the existing controller → service → repository structure. The database already contains `Account` and `Transaction` models, so no Prisma schema change or migration is needed. All endpoints are authenticated and mounted under `/api/v1`.

## Endpoints

| Method | Path | Behavior |
|---|---|---|
| POST | `/api/v1/accounts` | Create an account |
| GET | `/api/v1/accounts` | List the authenticated user's accounts |
| GET | `/api/v1/accounts/:id` | Get one owned account |
| PATCH | `/api/v1/accounts/:id` | Update name, type, or currency |
| DELETE | `/api/v1/accounts/:id` | Delete an account with no linked transactions |
| POST | `/api/v1/transactions` | Create an income or expense |
| GET | `/api/v1/transactions` | Filter, sort, and paginate transactions |
| GET | `/api/v1/transactions/:id` | Get one owned transaction |
| PATCH | `/api/v1/transactions/:id` | Update a transaction and rebalance accounts |
| DELETE | `/api/v1/transactions/:id` | Soft-delete a transaction and reverse its balance effect |

## Examples

Create an account:

```http
POST /api/v1/accounts
Authorization: Bearer <access-token>
Content-Type: application/json
```

```json
{"name":"Everyday account","type":"BANK","currency":"INR","openingBalance":"1250.00"}
```

Create an expense (amounts must be decimal strings to avoid binary floating-point input):

```json
{"accountId":"<account-uuid>","categoryId":"<category-uuid>","type":"EXPENSE","amount":"120.50","description":"Groceries","date":"2026-12-10"}
```

Filter transactions:

```http
GET /api/v1/transactions?type=EXPENSE&from=2026-12-01&to=2026-12-31&page=1&limit=20&sortBy=date&sortOrder=desc
```

Successful responses use the shared `ApiResponse` envelope (`success`, `statusCode`, `message`, `error`, `data`, and optional `meta`). Paginated transaction lists use the existing pagination metadata.

For example, account creation returns:

```json
{
  "success": true,
  "statusCode": 201,
  "message": "Account created successfully",
  "error": null,
  "data": {
    "id": "<account-uuid>",
    "userId": "<authenticated-user-uuid>",
    "name": "Everyday account",
    "type": "BANK",
    "balance": "1250.00",
    "currency": "INR",
    "createdAt": "2026-12-10T00:00:00.000Z",
    "updatedAt": "2026-12-10T00:00:00.000Z"
  },
  "meta": {}
}
```

## Validation and business rules

- Account names are 1–80 characters; supported account types are `CASH`, `BANK`, `SAVINGS`, `CREDIT_CARD`, `INVESTMENT`, and `OTHER`; currency is a three-letter code.
- Opening balances are non-negative decimal strings with at most two decimal places. Balance is not editable via PATCH; use transactions to change it.
- Transaction amounts are positive decimal strings with at most two decimal places and fit the schema's `Decimal(15,2)` range. Dates must be real `YYYY-MM-DD` calendar dates. Pagination limits are 1–100.
- Every transaction requires an owned account and an active category belonging to the user or a global category. Category type must match the transaction or be `BOTH`.
- Income credits and expense debits use Prisma Decimal values. Expenses and reversals that would make an account negative fail. Account rows are locked and transaction changes run at serializable isolation.
- Transaction deletion is soft deletion because the schema already includes `deletedAt`. Account deletion is blocked while any transaction, including a soft-deleted one, still references it.
- `userId` always comes from the verified access token. Read and mutation repository queries include that user ID, preventing cross-user access.

Run `bun run test` and `bun run build` from `server/`. No migration command is required for these modules.
