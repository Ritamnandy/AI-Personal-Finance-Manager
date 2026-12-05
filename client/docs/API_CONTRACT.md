# Flowza AI – Backend REST API Contract

All endpoints are configurable in `lib/core/constants/api_endpoints.dart` and use the `--dart-define=API_BASE_URL=<url>` base URL (defaults to `http://10.0.2.2:3000`).

All responses may be wrapped in the standard envelope:
```json
{
  "success": true,
  "message": "Optional message",
  "data": { }
}
```

## 1. Authentication

### `POST /api/v1/auth/register`
Request:
```json
{ "name": "Aarav Sharma", "email": "aarav@example.com", "password": "StrongPassword1!" }
```
Response (`201`):
```json
{
  "success": true,
  "data": {
    "user": { "id": "uuid", "name": "Aarav Sharma", "email": "aarav@example.com", "currency": "INR", "emailVerified": true },
    "accessToken": "jwt-access-token",
    "refreshToken": "jwt-refresh-token",
    "requiresEmailVerification": false
  }
}
```

### `POST /api/v1/auth/login`
Request: `{ "email": "aarav@example.com", "password": "StrongPassword1!" }`
Response (`200`): Same shape as `/register`.

### `POST /api/v1/auth/google`
Request: `{ "idToken": "google-oauth-id-token", "accessToken": "optional" }`
Response (`200`): Same shape as `/register` (backend-issued JWT pair).

### `POST /api/v1/auth/refresh`
Request: `{ "refreshToken": "jwt-refresh-token" }`
Response (`200`): `{ "accessToken": "new-access", "refreshToken": "new-refresh" }`

### `POST /api/v1/auth/logout`
Request: `{ "refreshToken": "jwt-refresh-token" }`

### `POST /api/v1/auth/forgot-password`
Request: `{ "email": "aarav@example.com" }`

### `POST /api/v1/auth/verify-otp`
Request: `{ "email": "aarav@example.com", "otp": "123456" }`
Response (`200`): `{ "success": true, "data": { "resetToken": "optional-reset-token" } }`

### `POST /api/v1/auth/reset-password`
Request: `{ "email": "aarav@example.com", "newPassword": "NewPassword1!", "otp": "123456", "resetToken": "optional" }`

### `GET /api/v1/auth/me`
Response (`200`): `{ "success": true, "data": { "id": "uuid", "name": "Aarav Sharma", "email": "aarav@example.com", "currency": "INR" } }`

## 2. User Profile
- `GET /api/v1/users/profile`
- `PATCH /api/v1/users/profile` (`{ "name": "...", "currency": "INR", "avatarUrl": "..." }`)
- `DELETE /api/v1/users/account`

## 3. Transactions
- `GET /api/v1/transactions?page=1&limit=20&type=EXPENSE&categoryId=...&search=...&startDate=...&endDate=...`
  Response:
  ```json
  {
    "success": true,
    "data": {
      "transactions": [
        {
          "id": "uuid",
          "amount": 450,
          "type": "EXPENSE",
          "categoryId": "cat-uuid",
          "categoryName": "Food & Dining",
          "description": "Blue Tokai Coffee",
          "date": "2026-12-01T10:00:00.000Z",
          "account": "Main Wallet"
        }
      ],
      "pagination": { "page": 1, "limit": 20, "total": 45, "hasMore": true }
    }
  }
  ```
- `POST /api/v1/transactions`
- `PATCH /api/v1/transactions/:id`
- `DELETE /api/v1/transactions/:id`

## 4. Categories
- `GET /api/v1/categories`
- `POST /api/v1/categories`
- `DELETE /api/v1/categories/:id`

## 5. Budgets
- `GET /api/v1/budgets?month=12&year=2026`
  Response:
  ```json
  {
    "success": true,
    "data": {
      "totalBudget": 25000,
      "totalSpent": 8500,
      "totalRemaining": 16500,
      "budgets": [
        {
          "id": "uuid",
          "categoryId": "cat-uuid",
          "categoryName": "Food & Dining",
          "limitAmount": 10000,
          "spentAmount": 8500,
          "remainingAmount": 1500,
          "month": 12,
          "year": 2026,
          "status": "WARNING"
        }
      ]
    }
  }
  ```
- `POST /api/v1/budgets`
- `PATCH /api/v1/budgets/:id`
- `DELETE /api/v1/budgets/:id`

## 6. Analytics & Reports
- `GET /api/v1/analytics/dashboard`
- `GET /api/v1/analytics/monthly?months=6`
- `GET /api/v1/analytics/categories?period=monthly`
- `GET /api/v1/reports/monthly`
- `POST /api/v1/reports/generate`

## 7. AI Finance Assistant
- `POST /api/v1/ai/chat`
  Request: `{ "message": "How much did I spend on food?", "conversationId": "optional-uuid" }`
  Response:
  ```json
  {
    "success": true,
    "data": {
      "conversationId": "conv-uuid",
      "message": {
        "id": "msg-uuid",
        "role": "ASSISTANT",
        "content": "You spent ₹8,500 on food this month.",
        "responseType": "EXPENSE_SUMMARY",
        "metadata": {
          "totalExpense": 8500,
          "category": "Food & Dining",
          "period": "December 2026"
        }
      }
    }
  }
  ```
  Supported `responseType` values:
  - `TEXT`
  - `TRANSACTION_CONFIRMATION` (triggers dashboard & budget sync when `transactionId` or `mutated: true` is present)
  - `EXPENSE_SUMMARY`
  - `BUDGET_PROGRESS`
  - `CATEGORY_BREAKDOWN`
  - `MONTHLY_REPORT`
  - `RECOMMENDATION`
- `GET /api/v1/ai/conversations`
- `GET /api/v1/ai/conversations/:id/messages`
- `DELETE /api/v1/ai/conversations/:id`
