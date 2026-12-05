# Flowza AI – Authentication & Token Security Flow

## Token Storage
- Access tokens and refresh tokens are stored exclusively via `FlutterSecureTokenStorage` (`flutter_secure_storage`).
- `SharedPreferences` is never used for passwords or raw JWT tokens (only theme mode, onboarding completion flag, and optional "Remember me" email).

## Automatic Token Refresh
1. `ApiAuthInterceptor` attaches `Authorization: Bearer <accessToken>` to all protected requests.
2. Public auth endpoints (`/auth/login`, `/auth/register`, `/auth/google`, `/auth/refresh`, `/auth/forgot-password`, `/auth/verify-otp`, `/auth/reset-password`) do not trigger refresh.
3. On HTTP `401`, `ApiAuthInterceptor` calls `TokenManager.refreshAccessToken`.
4. `TokenManager` uses an active `Completer<String?>` lock so concurrent `401` responses share **one** `POST /api/v1/auth/refresh` call.
5. On success, new tokens are persisted to secure storage and the original request is retried once with `_flowza_retried: true` to prevent infinite loops.
6. If refresh fails with `401`/`403`/`400`, tokens are cleared and `AuthProvider.handleSessionExpired()` redirects the user to `/welcome` via GoRouter's `refreshListenable`.

## Google Sign-In
- Uses `google_sign_in` (`GoogleSignIn.instance.authenticate()`), configurable via `--dart-define=GOOGLE_SERVER_CLIENT_ID=...`.
- Exchanges the Google `idToken` with `POST /api/v1/auth/google` for Flowza backend-issued access & refresh JWTs.
