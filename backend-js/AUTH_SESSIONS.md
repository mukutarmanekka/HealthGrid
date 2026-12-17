# Authentication sessions

HealthGrid uses short-lived access tokens and rotating refresh tokens.

## Token lifecycle

- Access tokens are HS256 JWTs with a 15-minute lifetime.
- Each login creates a session family identified by the JWT `sid` claim.
- Refresh tokens contain 256 bits of random data. The API stores only their SHA-256 hashes.
- Refresh tokens rotate on every successful refresh. The previous token is consumed and cannot be used again.
- Reuse of a consumed or revoked refresh token revokes the complete session family.
- A session family has a fixed 30-day lifetime from login; refreshing does not extend that deadline.
- Logout revokes the session family. Authenticated API requests check that the family still has an active refresh token, so logout and reuse detection invalidate access tokens before their JWT expiry.

## API contract

- `POST /api/auth/login` and `POST /api/auth/signup` return `access_token`, `refresh_token`, `token_type`, `expires_in`, `user_type`, and `user`.
- `POST /api/auth/refresh` accepts JSON `{ "refresh_token": "..." }` and returns the rotated token pair.
- `POST /api/auth/logout` accepts JSON `{ "refresh_token": "..." }` and revokes its session family.

The Flutter client stores both tokens with `flutter_secure_storage`, refreshes once after an eligible 401 response, and retries the original request once. Login, signup, refresh, and logout requests are excluded from automatic refresh retries.

## Database and deployment

The Sequelize `RefreshSession` model creates the `refresh_sessions` table. The backend startup calls `sequelize.sync({ alter: false })`, which creates this new table without altering existing tables. Deploy the backend and restart it so startup synchronization can create the table before serving requests.

Set `JWT_SECRET` to a stable secret of at least 32 bytes in every backend environment. Changing it invalidates existing access tokens; refresh sessions remain in the database but cannot mint tokens until the configured secret is restored or sessions are cleared.

## Operational considerations

- Refresh-token rotation and reuse detection depend on database transactions and conditional updates. Keep the backend connected to the same persistent database across instances.
- Authenticated requests perform a session lookup, trading one database read per request for immediate server-side session revocation.
- Keep the SQLite database persistent; deleting it invalidates all sessions.
- The current session family is device/login scoped. Logging out one family does not log out other devices.
