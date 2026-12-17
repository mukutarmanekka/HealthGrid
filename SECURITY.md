# HealthGrid security notes

HealthGrid is an MVP software project, not a validated clinical system. Do not use real patient records in tests, demos, screenshots, or issue reports. These controls do not establish HIPAA, ABDM, GDPR, or other clinical/security compliance.

## Backend runtime

- Node.js 22.9.0 or newer is required by the backend dependency tree.
- Local development defaults to SQLite at backend-js/healthgrid.sqlite.
- Production mode requires a PostgreSQL DATABASE_URL and DATABASE_SSL=true. The backend configures PostgreSQL TLS with certificate verification enabled. Do not disable certificate verification to work around certificate errors.
- The backend does not terminate public TLS itself. Put it behind a trusted HTTPS ingress/reverse proxy, enforce HTTPS there, and restrict direct access to the application port.
- Set ALLOWED_ORIGINS to exact trusted frontend origins. Never use * for authenticated health data.
- Keep secrets in a deployment secret manager. Never commit .env files.

## Required secrets

Generate independent values; do not reuse keys:
- JWT_SECRET: at least 32 random bytes.
- ENCRYPTION_KEY: 32 random bytes encoded as 64 hexadecimal characters.
- AUDIT_CHECKPOINT_KEY: a separate 32 random bytes encoded as 64 hexadecimal characters.

The encryption key must be backed up securely. Losing it makes encrypted fields unreadable. Do not rotate it without a separate re-encryption procedure. The audit checkpoint key must be separate from the database and stored with access controls independent of the database.

## Sensitive data at rest

AES-256-GCM model hooks encrypt these fields before database writes and decrypt them on model reads:
- patients: dob, blood_group
- clinical_entries: value, reference_range
- timeline_entries: title, description, doctor_name, facility

health_id remains plaintext for exact-match login and lookup. Database encryption does not protect backups, logs, uploaded originals, or data returned to an authorized caller. Configure encrypted storage/backups separately.

For an existing database, back it up first and preview the migration:

    cd backend-js
    npm run data:encrypt

Only after verifying a restorable backup and reviewing the dry-run counts should an operator apply it:

    npm run data:encrypt -- --apply --backup-confirmed

The apply command now requires the explicit --backup-confirmed flag and a valid encryption key. The migration is transactional and idempotent. Do not run it against a database until its backup has been verified. The local development database was empty during the final security review; no patient data was migrated as part of that review.

## Authentication, access, QR, and uploads

- Access and consent decisions are patient-owned and scoped.
- Access tokens are short-lived and validated against active server-side refresh sessions. Refresh tokens rotate; logout revokes the session family.
- QR redemption is doctor-authenticated, one-time, expiry-checked, revocable, scope-limited, and audited.
- OCR uploads are limited to 5 MiB and checked against PDF/JPEG/PNG content signatures. Signature checks are not antivirus scanning, complete file-format validation, or a guarantee against malicious/polyglot files. Production should add malware scanning, isolated storage, retention/deletion rules, and resource limits.

## Tamper-evident audit trail

Audit appends are transactional. SQLite uses an immediate write transaction; PostgreSQL serializes ledger writers with a database table lock. This prevents concurrent application instances using these supported dialects from independently appending to the same previous hash. Other database dialects are deliberately rejected by the audit writer until a locking strategy is implemented.

The hash chain detects modification, middle deletion, and reordering. It cannot by itself detect deletion of a trailing suffix or an administrator rewriting the entire table. Create signed checkpoints and store them outside the application/database in independently controlled immutable storage:

    npm run audit:checkpoint -- --output audit-checkpoint.json
    npm run audit:verify -- --checkpoint audit-checkpoint.json

The checkpoint file contains only the latest event ID, chain hash, timestamp, and HMAC signature; it contains no clinical content. A checkpoint can detect rollback/deletion before its anchored event. It does not automatically upload itself to immutable storage; that storage and its retention policy must be configured operationally.

## Dependency status

The latest npm audit review reports one remaining high-severity tar advisory in the SQLite/native-build dependency tree. A blanket tar 8 override breaks the current SQLite 6.0.1 source-build extraction helper (tar.extract with sync: true). The advisory is documented in backend-js/DEPENDENCY_SECURITY.md and is not represented as fixed. Do not force an override without a tested compatible SQLite build path.

## Verification

Run from backend-js:

    npm ci
    npm test
    npm audit
    npm run audit:verify

These are regression checks, not a penetration test, cryptographic audit, privacy assessment, or clinical validation.
