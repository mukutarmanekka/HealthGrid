# HealthGrid security notes

This repository is a software project, not a validated clinical system. Do not use real patient records in tests, demos, screenshots, or issue reports. These changes do not establish HIPAA, ABDM, GDPR, or other clinical/security compliance.

## Backend configuration

- Set `JWT_SECRET` to a unique random value of at least 32 bytes.
- Set `ENCRYPTION_KEY` to a separate randomly generated 32-byte key represented as 64 hexadecimal characters.
- Restrict `ALLOWED_ORIGINS` to exact trusted origins.
- Use HTTPS at the deployment ingress. CORS and Helmet do not encrypt network traffic.
- Keep secrets in the deployment secret manager; never commit `.env` files.

## Encryption format and existing data

The backend encryption helper now uses AES-256-GCM with a fresh 96-bit nonce and authentication tag for each encrypted value. The stored envelope format is `v1:base64(iv):base64(tag):base64(ciphertext)`.

The previous helper used Base64 encoding only; it was not encryption. Existing Base64-encoded database values are not compatible with the new authenticated format. Before rolling this change out against a database containing values written by the previous helper, perform a controlled migration from a protected backup, decode legacy Base64 values, encrypt them with the new key, verify the result, and retain a rollback plan. Do not assume existing data is protected at rest merely because the helper has changed.

The current models do not consistently apply this helper to every sensitive database column. Database/storage encryption at rest and key rotation remain deployment-level work and require a separate validated migration.

## Consent, access, and QR

- Patients approve and revoke doctor access requests.
- Doctor access is based on the primary doctor relationship or an `Approved` access request.
- Revocation changes the grant status to `Revoked`, which no longer satisfies access checks.
- Existing QR token creation hashes token material before persistence, caps the requested lifetime at 60 minutes, and permits patient-owned revocation. There is no QR redemption endpoint in the current backend; do not treat token generation alone as an implemented sharing flow.

## Uploads and transport

Uploads are limited to a 5 MiB file and the declared MIME allowlist of PDF, JPEG, and PNG. MIME headers are client-supplied metadata, not content inspection; production deployment should add file-signature validation, malware scanning, isolated storage, retention/deletion rules, and cleanup of failed uploads. HTTPS must be enforced by the deployment ingress.

## Tests

Run from `backend-js`:

```sh
npm ci
npm test
```

Tests use synthetic strings and mocked model methods. They are regression checks, not a penetration test, cryptographic audit, privacy assessment, or clinical validation.
