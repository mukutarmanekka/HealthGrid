# QR token redemption

Patient-generated QR tokens are short-lived, one-time bearer grants. The raw token is returned only at generation time; the database stores its SHA-256 hash.

## API

- `POST /api/qr/generate?scope=all&expiry_minutes=5` — authenticated patients only.
- `POST /api/qr/redeem` — authenticated doctors only; JSON body: `{"token":"<64-character-hex-token>"}`.
- `POST /api/qr/revoke/:id` — the owning patient can revoke a token before redemption.

Redemption rejects unknown, expired, revoked, and previously redeemed tokens with the same not-found response. A conditional database update claims the token once, so concurrent redemption attempts cannot both succeed. The returned payload contains the patient demographics and timeline/clinical records permitted by the token scope. The `last_6_months` scope filters both record collections using their respective date columns.

Successful redemption creates a consent-log entry and a metadata-only access-audit event. The raw token and clinical values are never written to the access-audit chain.

The QR token is consumed before the record payload is returned. If downstream record retrieval fails, the token remains consumed; the patient must generate a new QR token. This is intentionally fail-closed.
