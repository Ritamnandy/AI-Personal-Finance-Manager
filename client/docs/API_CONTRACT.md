# Flowza AI client/server API contract

The server routes in `server/src/app.ts` and each route validator are the source of truth. The client base URL is configurable with `API_BASE_URL`; the default `http://10.0.2.2:3000` reaches a backend on the host machine from an Android emulator.

Successful responses use `{ "success": true, "statusCode": 200, "message": "...", "data": ... }`. Paginated transaction responses put page metadata in `meta` alongside `data`. Error responses use the server error envelope; development client failures are logged in the `flutter run` terminal without request or response bodies.

## Authentication and profile

- `POST /api/v1/auth/register`: `{ fullName, email, password }`
- `POST /api/v1/auth/login`: `{ email, password }`
- `POST /api/v1/auth/google`: `{ idToken }`
- `POST /api/v1/auth/verify`: `{ email, otp }`
- `POST /api/v1/auth/resend-otp`: `{ email }`
- `POST /api/v1/auth/refreshtoken`: `{ refreshToken }`
- `DELETE /api/v1/auth/logout`
- `POST /api/v1/auth/forgot-password`: `{ email }`
- `POST /api/v1/auth/reset-password`: `{ token, otp, password }`
- `GET /api/v1/users/me`, `PATCH /api/v1/users/me` (`{ fullName }`), `POST /api/v1/users/me/profile-image`, `DELETE /api/v1/users/me`

## Accounts, transactions, categories, and budgets

- Accounts: `GET|POST /api/v1/accounts`, `GET|PATCH|DELETE /api/v1/accounts/:id`. Transaction creation requires `accountId`.
- Transactions: `GET|POST /api/v1/transactions`, `GET|PATCH|DELETE /api/v1/transactions/:id`. Filters are `page`, `limit`, `type`, `categoryId`, `accountId`, `from`, `to`, `sortBy`, and `sortOrder`. Create/update amounts are decimal strings; dates use `YYYY-MM-DD`. Transaction bodies accept `accountId`, `categoryId`, `type`, `amount`, `description`, and `date`.
- Categories: `GET|POST /api/v1/categories`, `GET|PATCH|DELETE /api/v1/categories/:id`; optional list filters are `q` and `type`.
- Budgets: `GET /api/v1/budgets`, `GET /api/v1/budgets/summary`, `POST /api/v1/budgets`, `GET|PATCH|DELETE /api/v1/budgets/:id`, and `GET /api/v1/budgets/:id/progress`. The optional `month` query uses `YYYY-MM`. Create/update fields are `categoryId`, `amount`, `period`, `startDate`, `endDate`, and `alertThreshold`.

## Analytics, reports, and AI

- Analytics: `GET /api/v1/analytics/overview`, `/monthly`, `/categories`, `/trends`, `/trends/monthly`, and `/comparison`. Month filters use `month=YYYY-MM`; `/trends` uses `from` and `to` dates.
- Reports: `GET /api/v1/reports/monthly`, `/custom`, `/categories`, and `/budgets`. Monthly report filters use `month=YYYY-MM`; custom reports use `from` and `to`.
- AI: `POST /api/v1/ai/chat` and `/chat/stream` accept `{ message, conversationId? }`; conversation list and message routes accept `page` and `limit`; conversation deletion is `DELETE /api/v1/ai/conversations/:id`.
