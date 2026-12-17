# Access audit trail

Authenticated record reads, patient profile reads, consent requests/decisions, denied record-ID reads, and QR token creation/revocation append metadata-only events to access_audit_logs.

Each event records actor and patient identifiers, event/resource type, outcome, timestamp, previous hash, and SHA-256 event hash. Clinical values, diagnoses, file contents, raw QR tokens, and IP addresses are not stored in this audit table.

## Append coordination

- A process-local queue reduces contention inside one Node process.
- SQLite uses an IMMEDIATE transaction so the database write lock is acquired before reading the current chain head.
- PostgreSQL acquires an EXCLUSIVE table lock inside the append transaction. This serializes ledger writers across application instances while allowing ordinary reads.
- The new event and its predecessor hash are committed in the same transaction. A failed append rolls back without advancing the chain.
- Other database dialects fail closed until a database-specific locking strategy is added.

The PostgreSQL table lock is intentionally conservative. If audit write volume becomes high, replace it with a dedicated singleton chain-head row and a carefully tested row-lock/update strategy rather than removing serialization.

## Verify the local chain

Run from backend-js:

    npm run audit:verify

Verification fails if an event is modified, removed from the middle, or reordered.

## External checkpoints

The chain alone cannot detect deletion of a trailing suffix. Create a checkpoint using a dedicated AUDIT_CHECKPOINT_KEY (32 random bytes encoded as 64 hex characters):

    npm run audit:checkpoint -- --output audit-checkpoint.json

The checkpoint includes the latest event ID, hash, timestamp, and HMAC signature. Store it outside the application host and database in immutable or independently administered storage. Do not store the only copy beside the database.

Verify the chain against the saved checkpoint:

    npm run audit:verify -- --checkpoint audit-checkpoint.json

A missing anchored event, changed anchored hash, or invalid checkpoint signature fails verification. This detects rollback/deletion of events up to the saved checkpoint. It does not automatically upload checkpoints or guarantee that the external storage is immutable; configure access controls, retention, and periodic checkpoint creation operationally.
