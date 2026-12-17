# Access audit trail

Authenticated record reads, patient profile reads, consent requests/decisions, and QR token creation/revocation append metadata-only events to `access_audit_logs`.

Each event records actor and patient identifiers, event/resource type, outcome, timestamp, previous hash, and SHA-256 event hash. Clinical values, diagnoses, file contents, raw QR tokens, and IP addresses are not stored in this audit table.

## Verify

Run from `backend-js`:

```sh
npm run audit:verify
```

A valid result reports the number of checked events. Verification fails if an event is modified, removed from the middle, or reordered.

## Deployment limitations

- Appends are serialized within one Node.js process. Multiple application instances require database-level locking/serialization to prevent concurrent chain forks.
- A database administrator who can rewrite the entire table can recompute the chain. This is tamper-evident, not immutable/WORM storage.
- Production should periodically anchor the latest chain hash in a separately controlled system or immutable storage and restrict database write permissions.
- Verification checks the chain as currently stored. It cannot detect deletion of a trailing suffix unless compared with an externally anchored checkpoint.
