# Sensitive data encryption

The API encrypts selected patient and clinical fields at the Sequelize model boundary using AES-256-GCM. New writes are encrypted before reaching the database; normal model reads and create/save responses expose decrypted values to the existing API. The v1 prefix identifies the authenticated-encryption format.

Encrypted fields:
- patients: dob, blood_group
- clinical_entries: value, reference_range
- timeline_entries: title, description, doctor_name, facility

health_id remains plaintext for exact-match login and patient lookup. Database encryption does not cover backups, logs, uploaded originals, or values returned to authorized API callers.

## Key management

Set ENCRYPTION_KEY to a stable, randomly generated 32-byte key encoded as 64 hexadecimal characters. Keep it in a secret manager and maintain a protected backup. Losing or changing the key makes encrypted fields unreadable. Do not rotate this key without a separate re-encryption procedure.

## Existing database migration

Back up the database and verify that the backup can be restored before applying encryption. First preview the number of values that would be encrypted:

    npm run data:encrypt

The dry run is read-only and does not require the encryption key. Review the counts and confirm that the target database is correct. Then configure the stable ENCRYPTION_KEY and apply only after a verified backup:

    npm run data:encrypt -- --apply --backup-confirmed

The apply operation requires both --apply and --backup-confirmed, validates the key before mutation, runs transactionally, skips null and already-encrypted values, and can be safely rerun. The migration outputs counts only, not patient values.

The earlier Base64-only helper in repository history was not called by application code. The migration therefore does not guess whether arbitrary strings are Base64: decoding ordinary user data would risk corruption. If data was manually encoded outside the application, identify and verify those rows separately.

The local development database inspected during the final security review contained zero rows in the three affected tables. No live or production database was available, and no real patient data was modified.
