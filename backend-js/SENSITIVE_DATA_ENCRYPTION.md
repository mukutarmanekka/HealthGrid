# Sensitive data encryption

The API encrypts selected patient and clinical fields at the Sequelize model boundary using AES-256-GCM. New writes are encrypted before reaching the database; normal model reads and create/save responses expose decrypted values to the existing API. The `v1:` prefix identifies the authenticated-encryption format. Existing `health_id` values remain searchable and are not encrypted by this change because login and patient lookup use exact-match queries on that field.

Encrypted fields:

- `patients`: `dob`, `blood_group`
- `clinical_entries`: `value`, `reference_range`
- `timeline_entries`: `title`, `description`, `doctor_name`, `facility`

Set `ENCRYPTION_KEY` to a stable, randomly generated 32-byte key encoded as 64 hexadecimal characters. Keep it outside source control and back it up securely. Losing or changing the key makes encrypted fields unreadable. Do not rotate this key without a separate re-encryption procedure.

## Existing database migration

Back up the database before applying the migration. From `backend-js`, first preview the number of fields that would be encrypted:

```sh
npm run data:encrypt
```

Apply the migration only after reviewing the preview:

```sh
npm run data:encrypt -- --apply
```

The migration is transactional, skips null and already-encrypted values, and can be safely rerun. It encrypts existing plaintext values in the listed columns.

The earlier Base64-only helper in the repository history was not called by application code, so the repository provides no evidence that it ever stored Base64-encoded values in these columns. The migration deliberately does not guess whether arbitrary strings are Base64: silently decoding ordinary user data would risk corruption. If a database was modified outside the application and contains manually Base64-encoded values, identify and verify those rows separately before migrating them.

This protects the selected fields at rest in the database. It does not encrypt database backups, logs, uploaded source files, or data returned to an authorized API caller, and it is not a claim of clinical or regulatory compliance.
