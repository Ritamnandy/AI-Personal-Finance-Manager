# API Documentation

> Status: documentation of the current server implementation. Confirm deployment hostnames, token lifetimes, and any infrastructure limits with the deployment configuration before publishing externally.

## 1. Overview

This service is a personal finance REST API for user accounts, financial accounts, transactions, categories, budgets, analytics, reports, and an AI finance assistant. It is implemented in TypeScript on Node.js with Express 5, Zod request validation, Prisma/PostgreSQL persistence, and Redis-backed rate limits and job queues.

All API routes are mounted under `/api/v1`. The `/` health-like root responds with `{"message":"Server is running!"}`. There is no `/api/v1/health` handler in the current route table.

### Assumptions and deployment-specific values

| Topic | Current behavior / assumption |
|---|---|
| Language/framework | TypeScript, Node.js, Express 5. Development uses Bun; `npm run build` compiles with TypeScript. |
| Authentication | JWT access token in `Authorization: Bearer <token>`, verified as HS256. Refresh token may be supplied as JSON `token`/`refreshToken` or as a cookie. Login/refresh response token field names and expiration values should be confirmed from service/config before client integration. |
| Versioning | URI versioning, currently `/api/v1`. |
| Storage | PostgreSQL through Prisma; Redis is used for rate-limit state and background jobs. Profile images are uploaded through the server's configured image provider. |
| Public base URL | Deployment-specific; use `https://<your-api-host>/api/v1`. No hostname is hard-coded in the app. |
| Rate limits | Values below reflect middleware configuration. Redis store errors are configured to pass requests through. |

## 2. Base URL, headers, and formats

Base URL: `https://<your-api-host>/api/v1`

Send JSON requests with:

```http
Content-Type: application/json
Accept: application/json
Authorization: Bearer <access-token>
```

`Authorization` is required on all user, account, transaction, category, budget, analytics, report, and AI routes. Auth routes are public except `DELETE /auth/logout`, which requires an access token. The JSON body parser accepts up to 30 KB. Profile image upload uses `multipart/form-data` (see endpoint notes).

Dates use `YYYY-MM-DD`; month filters use `YYYY-MM`. Currency values use three uppercase letters, such as `USD`. Monetary amounts are represented as decimal strings with up to two fractional digits to avoid floating-point ambiguity.

## 3. Authentication

1. Register using `POST /auth/register`.
2. Verify the email with the one-time code using `POST /auth/verify`.
3. Sign in using `POST /auth/login` (or `POST /auth/google`).
4. Send the returned access token as a bearer token for protected routes.
5. Refresh via `POST /auth/refreshtoken`; logout with `DELETE /auth/logout`.

The middleware requires an access JWT with `type: "access"` and a string user `id`; it also checks the user/session state in the database. Missing, expired, malformed, or invalidated tokens return 401. The precise access/refresh token expiry and cookie attributes are configuration/service details and are not inferred here.

### Rate limits

Rate limit responses include draft-7 `RateLimit` headers and `Retry-After` when available. Exceeded limits return HTTP 429.

| Scope | Limit |
|---|---|
| General `/api/v1` | 300 requests per IP per 15 minutes; auth and health paths are skipped |
| User/account/transaction/category/budget/analytics/report routes | 60 requests per user (or IP before authentication) per minute |
| AI routes | 10 requests per user (or IP) per minute |
| Login | Up to 20 failed attempts per IP and 5 failed attempts per normalized email per 15 minutes |
| Register | 10 per IP per 10 minutes |
| Verify email | 20 per IP per 10 minutes |
| Resend OTP, forgot/reset password | 10 per IP per 10 minutes per route |
| Refresh token | 30 per IP per 10 minutes |
| Google login | 20 per IP per 10 minutes |
| Logout | 20 per IP per 10 minutes |

## 4. Response and error conventions

Successful JSON responses generally use this envelope:

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Transaction retrieved successfully",
  "error": null,
  "data": {}
}
```

Paginated responses add `meta`:

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Transactions retrieved successfully",
  "error": null,
  "data": [],
  "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 0, "hasNextPage": false, "hasPrevPage": false }
}
```

Errors use `success: false`, `statusCode`, `message`, `error` (usually an array), and `data: null`. Validation failures are HTTP 422 with `message: "Validation error"` and field objects such as `{ "field": "amount", "message": "..." }`. Invalid JSON/body shape is 400. Common statuses are 400 (bad input), 401 (auth/session), 403 (forbidden), 404 (missing route/resource), 409 (conflict/duplicate/reference), 413 (body too large), 422 (schema validation), 429 (rate limit), 500 (unexpected server failure), 503 (service/database unavailable), and 504 (database timeout). In production, non-operational 5xx details are hidden behind `Internal Server Error`.

Authentication failures use `message: "Unauthorized request"` and `error` values including `TOKEN_MISSING`, `TOKEN_EXPIRED`, `TOKEN_INVALID`, and `SESSION_INVALID`; they also set `WWW-Authenticate: Bearer realm="api"`.

Unknown body/query/parameter keys are rejected by strict Zod schemas. Empty PATCH bodies are rejected where update validation is present. A database unique conflict generally returns 409; resources belonging to another user should not be assumed accessible.

## 5. Endpoint catalog

All paths below are relative to `/api/v1`. Unless stated otherwise, request and response bodies are JSON, authenticated endpoints require the bearer header, and validation errors return 422.

### Auth — `/auth`

| Method/path | Auth | Description and payload |
|---|---|---|
| `POST /auth/register` | No | `{ "fullName": "Asha Rao", "email": "asha@example.com", "password": "StrongPass1!" }`. Name 3–50 chars; email max 100; password 8–64 chars and must include upper/lowercase, digit, special character. Returns 202. |
| `POST /auth/verify` | No | `{ "email": "asha@example.com", "otp": "123456" }`. Returns 200. |
| `POST /auth/resend-otp` | No | `{ "email": "asha@example.com" }`. Returns 200. |
| `POST /auth/login` | No | `{ "email": "asha@example.com", "password": "..." }`. Returns 200 with service-produced auth data. |
| `POST /auth/google` | No | `{ "idToken": "<Google ID token>" }`; token max 8192 chars. Returns 200. |
| `POST /auth/forgot-password` | No | `{ "email": "asha@example.com" }`. Returns 200. |
| `POST /auth/reset-password` | No | `{ "token": "...", "otp": "123456", "password": "StrongPass1!" }`. Returns 200. |
| `POST /auth/refreshtoken` | No | Refresh token from JSON `{ "token": "..." }` or `{ "refreshToken": "..." }`, or configured cookie. Returns 200; no schema middleware is applied. |
| `DELETE /auth/logout` | Yes | Requires bearer access token. Controller invalidates the current session; returns 200. (The validator defines a `refreshToken` body schema, but this route does not attach it.) |

Auth success envelope example (token field names are service-defined):

```json
{"success":true,"statusCode":200,"message":"Login successful","error":null,"data":{"accessToken":"<access-token>","refreshToken":"<refresh-token>"}}
```

### Users — `/users`

| Method/path | Description and payload |
|---|---|
| `GET /users/me` | Return current authenticated user's profile. |
| `PATCH /users/me` | `{ "fullName": "Asha Rao" }`; only `fullName` is editable, 3–50 chars, at least one field required. |
| `POST /users/me/profile-image` | Authenticated multipart upload through `profileImageUpload`; send the configured image file field. File constraints/provider configuration are deployment-specific. |

### Accounts — `/accounts`

| Method/path | Description and payload |
|---|---|
| `POST /accounts` | Create account: `{ "name":"Main bank", "type":"BANK", "currency":"USD", "openingBalance":"1250.00" }`. Name 1–80 chars; type `CASH\|BANK\|SAVINGS\|CREDIT_CARD\|INVESTMENT\|OTHER`; optional currency is 3 letters; opening balance is a non-negative decimal. |
| `GET /accounts` | List current user's accounts. |
| `GET /accounts/{id}` | Get account by UUID. |
| `PATCH /accounts/{id}` | Update one or more of `name`, `type`, `currency`; empty body rejected. |
| `DELETE /accounts/{id}` | Delete account; linked-data constraints may cause conflict. |

### Transactions — `/transactions`

| Method/path | Description and payload |
|---|---|
| `POST /transactions` | Create `{ "accountId":"<uuid>", "categoryId":"<uuid>", "type":"EXPENSE", "amount":"25.50", "description":"Lunch", "date":"2026-12-10" }`. Type `INCOME\|EXPENSE`; amount > 0 with at most 2 decimals; description max 500. |
| `GET /transactions` | List/filter, paginated; query schema below. |
| `GET /transactions/{id}` | Get transaction by UUID. |
| `PATCH /transactions/{id}` | Any non-empty subset of accountId, categoryId, type, amount, description (nullable), date. |
| `DELETE /transactions/{id}` | Delete transaction; returns 200 with `data: null`. |

Transaction list query parameters: `type` (`INCOME|EXPENSE`), `categoryId` UUID, `accountId` UUID, `from` and `to` dates (inclusive range expected; verify service behavior), `page` (default 1, >=1), `limit` (default 20, 1–100), `sortBy` (`date|amount|createdAt`, default `date`), and `sortOrder` (`asc|desc`, default `desc`). If both dates are supplied, `from` must not exceed `to`.

### Categories — `/categories`

| Method/path | Description and payload |
|---|---|
| `POST /categories` | `{ "name":"Food", "type":"EXPENSE", "icon":"utensils", "color":"#336699" }`; type `INCOME|EXPENSE|BOTH`, name 1–60 chars; icon/color optional and nullable. |
| `GET /categories` | List categories; optional `q` (max 60 chars) and `type`. |
| `GET /categories/search` | Same query validation/handler as category list. |
| `GET /categories/{id}` | Get category by UUID. |
| `PATCH /categories/{id}` | Update non-empty subset of name, type, icon, color. |
| `DELETE /categories/{id}` | Delete category; linked-data constraints may cause conflict. |

### Budgets — `/budgets`

| Method/path | Description and payload |
|---|---|
| `POST /budgets` | `{ "categoryId":"<uuid-or-null>", "amount":"500.00", "period":"MONTHLY", "startDate":"2026-12-01", "endDate":"2026-12-31", "alertThreshold":80 }`. `categoryId` optional/nullable; amount > 0; period `WEEKLY|MONTHLY|YEARLY` (defaults `MONTHLY`); threshold integer 1–100 (defaults 80); start must be on/before end. |
| `GET /budgets` | List budgets; optional `month=YYYY-MM`. |
| `GET /budgets/summary` | Budget summary; optional `month=YYYY-MM`. |
| `GET /budgets/{id}/progress` | Progress for UUID budget. |
| `GET /budgets/{id}` | Get budget. |
| `PATCH /budgets/{id}` | Update non-empty subset of create fields; start/end order checked when both supplied. |
| `DELETE /budgets/{id}` | Delete budget. |

### Analytics — `/analytics`

All endpoints require auth. Month query is optional `month=YYYY-MM`.

| Method/path | Query | Description |
|---|---|---|
| `GET /analytics/overview` | `month` | Overview metrics. |
| `GET /analytics/monthly` | `month` | Monthly analytics. |
| `GET /analytics/categories` | `month` | Category analytics. |
| `GET /analytics/trends/monthly` | `month` | Monthly trend series. |
| `GET /analytics/comparison` | `month` | Comparison analytics. |
| `GET /analytics/trends` | Required `from=YYYY-MM-DD`, `to=YYYY-MM-DD`; from <= to | Date-range trends. |

### Reports — `/reports`

| Method/path | Query | Description |
|---|---|---|
| `GET /reports/monthly` | Optional `month=YYYY-MM` | Monthly report. |
| `GET /reports/categories` | Optional `month=YYYY-MM` | Category report. |
| `GET /reports/budgets` | Optional `month=YYYY-MM` | Budget report. |
| `GET /reports/custom` | Required `from=YYYY-MM-DD`, `to=YYYY-MM-DD`; from <= to | Custom date-range report. |

### AI assistant — `/ai`

All endpoints require bearer auth and have a 10/minute user/IP limit.

| Method/path | Description and payload |
|---|---|
| `POST /ai/chat` | `{ "message":"Summarize my spending", "conversationId":"<optional UUID>" }`; message is trimmed, 1–4000 chars; unknown fields rejected. |
| `POST /ai/chat/stream` | Same authenticated request body and validation as `/ai/chat`; responds as SSE with `status` events while tools run, then a `complete` event with the normal API response. Errors after streaming starts arrive as an `error` event. |
| `GET /ai/conversations` | Pagination: `page` default 1, `limit` default 30, range 1–100. |
| `GET /ai/conversations/{id}/messages` | UUID path id; same page/limit query. |
| `DELETE /ai/conversations/{id}` | Delete conversation by UUID. |

## 6. Example requests

Create a transaction:

```sh
curl -X POST 'https://<your-api-host>/api/v1/transactions' \
  -H 'Authorization: Bearer <access-token>' \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json' \
  --data '{"accountId":"11111111-1111-4111-8111-111111111111","categoryId":"22222222-2222-4222-8222-222222222222","type":"EXPENSE","amount":"25.50","description":"Lunch","date":"2026-12-10"}'
```

List newest matching expenses (adapt identifiers and host):

```sh
curl 'https://<your-api-host>/api/v1/transactions?type=EXPENSE&page=1&limit=20&sortBy=date&sortOrder=desc' \
  -H 'Authorization: Bearer <access-token>' \
  -H 'Accept: application/json'
```

Validation error example:

```json
{
  "success": false,
  "statusCode": 422,
  "message": "Validation error",
  "error": [{ "field": "amount", "message": "Amount must be greater than zero" }],
  "data": null
}
```

## 7. Pagination, filtering, and sorting

Only transaction and AI conversation/message list routes explicitly define pagination in their route validators. Transactions use `page`/`limit` and return pagination metadata in `meta`; AI uses page/limit defaults but its controller-specific response shape should be checked before assuming metadata. Do not assume pagination, filtering, or sorting on other collection routes unless added to their schemas. Unknown query keys are rejected on validated query routes. Transaction filter/sort options are enumerated above.

## 8. Versioning, deprecation, and changes

The current API version is `/api/v1`. Introduce incompatible changes under a new URI version and keep the existing version available during a communicated migration window. No formal deprecation schedule or sunset header is configured in the inspected server; publish dates and migration windows with each future deprecation.

### Changelog

| Date | Notes |
|---|---|
| 2026-12-10 | Initial documentation of implemented `/api/v1` route catalog. |

## 9. Security and operational notes

- Use HTTPS in production; never place access/refresh tokens in URLs or logs.
- Keep JWT secrets, database credentials, Redis credentials, Google OAuth configuration, and image provider credentials in deployment secrets.
- Treat all user-supplied IDs as scoped to the authenticated user; do not rely on UUID obscurity for authorization.
- Passwords are validated for length and composition during registration/reset. Do not trim passwords.
- The API sets Helmet security headers, enables compression, and trusts one proxy hop; deploy behind a correctly configured trusted proxy.
- The JSON body limit is 30 KB. The AI message limit is 4000 chars.
- Rate limits are stored in Redis and can be shared across application instances.
- Production hides details for unexpected server failures. Avoid returning financial data in logs or telemetry.

## 10. Testing and documentation maintenance

Run the repository's existing tests with `bun run test` (the package script loads `.env.test`). Build with `bun run build`. Examples above can also be run in Postman, Insomnia, or any HTTP client by setting the base URL and bearer token.

To keep docs aligned with code, review `src/app.ts`, `src/routes/*.ts`, `src/ai/ai.routes.ts`, `src/validators/*.ts`, controllers, and middleware when routes change. A future improvement is to define OpenAPI 3.1 schemas alongside Zod validation (or generate them from Zod), serve a versioned OpenAPI JSON document, and validate examples in CI. No OpenAPI generation/validation tool is currently configured in `package.json`.
