# Categories, budgets, analytics, reports, AI, and observability

## Architecture

The new HTTP modules follow controller → service → repository. Existing transaction/account services are reused by the AI tools. Protected routes take ownership only from `req.user.id`. The AI route is authenticated and uses the existing per-user AI limiter. Prisma Decimal is used for money, and aggregation output keeps currencies separate. There is no PDF/CSV exporter because the repository has no export convention or dependency.

## API routes

All paths use the existing `/api/v1` prefix and the common `ApiResponse` envelope.

| Method | Path | Purpose |
|---|---|---|
| POST/GET | `/api/v1/categories` | Create/list active custom and system categories |
| GET | `/api/v1/categories/search?q=food&type=EXPENSE` | Search categories |
| GET/PATCH/DELETE | `/api/v1/categories/:id` | Read/update/delete an owned custom category |
| POST/GET | `/api/v1/budgets` | Create/list category or overall budgets |
| GET | `/api/v1/budgets/summary?month=2026-12` | Monthly progress for budgets overlapping that calendar month |
| GET | `/api/v1/budgets/:id/progress` | Calculate actual expense progress for the stored budget period |
| GET/PATCH/DELETE | `/api/v1/budgets/:id` | Read/update/delete an owned budget |
| GET | `/api/v1/analytics/overview?month=2026-12` | Monthly totals, balances, categories, and budget utilization |
| GET | `/api/v1/analytics/monthly?month=2026-12` | Monthly totals |
| GET | `/api/v1/analytics/categories?month=2026-12` | Income and expense grouped by category/currency |
| GET | `/api/v1/analytics/trends?from=2026-12-01&to=2026-12-10` | Daily grouped trend |
| GET | `/api/v1/analytics/trends/monthly?month=2026-12` | Six calendar months of trends |
| GET | `/api/v1/analytics/comparison?month=2026-12` | Current vs prior month expense change, per currency |
| GET | `/api/v1/reports/monthly?month=2026-12` | Generate and persist a monthly report |
| GET | `/api/v1/reports/custom?from=2026-12-01&to=2026-12-10` | Custom date-range totals and category breakdown |
| GET | `/api/v1/reports/categories?month=2026-12` | Category report |
| GET | `/api/v1/reports/budgets?month=2026-12` | Budget performance report |
| POST | `/api/v1/ai/chat` | Finance assistant conversation |

AI request example:

```json
{"message":"How much did I spend this month?","conversationId":"<optional-conversation-uuid>"}
```

The response data contains a `conversationId` and assistant `response`. The first chat response creates a conversation if one was not supplied.

## AI graph and memory

The graph has an agent node, a typed state, and a conditional tool node. `ChatGroq` uses the configured `env.GROQ_API_KEY` and the configured `openai/gpt-oss-20b` model identifier. Tools cover account/category lookup, transaction search/read/create/update/delete, budgets, analytics, and monthly reports. Mutations become pending actions; the server issues a random token bound to the authenticated user and validated arguments, stores it with the assistant message, and expires it after ten minutes. The action is atomically claimed once and only runs when the same conversation receives exactly `CONFIRM <token>`.

Conversation history is stored in the existing `AiConversation`/`AiMessage` tables. Only the authenticated owner can load a thread; at most ten recent messages are passed to the model, and each stored message is capped at 4,000 characters. Credential-like input is rejected before persistence. No transaction history is placed into the prompt unless fetched through an explicit tool.

## Data and assumptions

- System categories are rows with `userId = NULL`; users can see them but only modify their own custom categories. Categories referenced by any transaction or budget cannot be deleted.
- Budgets can be category-specific or overall (`categoryId = NULL`). The schema now includes `alertThreshold` (integer 1–100, default 80). `period` is descriptive; actual spending is bounded by the explicit inclusive `startDate`/`endDate` fields. Month filters select budgets whose period overlaps that calendar month.
- Budget progress counts only non-deleted `EXPENSE` transactions within the budget dates and in the user's base currency. Analytics provide per-currency buckets; scalar headline month totals use the user's base currency. There is no FX rate provider, so currencies are never combined or converted.
- Report monthly scalar columns use the user's base currency. The JSON summary also records totals grouped by currency, categories, and budgets.
- Calendar ranges use UTC midnight because the user model has no timezone setting. Custom reports include exact date-range category totals.
- AI confirmations are one-use and expire after ten minutes. If the confirmed write fails, the token remains consumed to prevent retries from duplicating an operation; the user can submit a new request.
- Observability uses the existing Pino logger, in-process counters, and AsyncLocalStorage request/graph trace IDs. The project has no OpenTelemetry exporter or external error tracking provider; `configureErrorReporter` supports an injected sanitized reporter without adding a vendor dependency. Metrics are process-local and reset on restart.

## Schema and migration

Changed the `Budget.categoryId` relation to nullable for overall budgets and added `alertThreshold`. Added migration `20261210120000_budget_overall_threshold`. It has not been applied. To apply in a deployment, review it and run:

```sh
bunx prisma migrate deploy
bunx prisma generate
```

Prisma Client generation was run locally after the schema change. No database migration or destructive database command was run.

## Verification

Run `bun run test` and `bun run build`. The suite uses deterministic mocks and does not require Groq, PostgreSQL, or Redis access. The AI model call itself and actual PostgreSQL locking/migration behavior still need verification in a properly configured staging environment.
