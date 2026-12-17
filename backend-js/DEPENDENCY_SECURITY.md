# Dependency Security Review

Audit reviewed: 2026-12-17 (`npm audit`).

## Remediated finding

- `uuid` (moderate): Sequelize 6.37.8 depends on `uuid` 8.3.2, affected by GHSA-w5hq-g745-h8pq. A root npm override pins `uuid` to 11.1.1. Sequelize 6 uses the CommonJS `uuid.v1` and `uuid.v4` exports; uuid 11.1.1 retains both. This avoids a Sequelize major-version migration or downgrade. The installed exports and the full backend test suite were verified.

## Remaining finding: `tar` (high)

- `tar` 7.5.24 is pulled in by `sqlite3` 6.0.1 and `node-gyp` 12.4.0. npm reports multiple advisories and offers a fix in `tar` 8.0.2 or newer.
- A blanket override to `tar` 8.0.2 is not safe for this dependency tree: `sqlite3` 6.0.1's source-build helper calls `tar.extract({ sync: true, ... })`. `tar` 8 replaces the old sync-option pattern with separate synchronous exports such as `extractSync`. The override can therefore break native SQLite builds from source, even though the normal prebuilt-binary test path may pass.
- The `tar` dependency is currently used in the SQLite/node-gyp installation and build path, not by HealthGrid's HTTP request handlers. It remains a build-time supply-chain risk and is not being represented as fixed. Revisit when sqlite3/node-gyp provide a compatible patched dependency range or when the SQLite build helper can be upgraded and tested safely.

## Runtime requirement

The dependency tree includes `node-gyp` 12, whose supported Node range is `^20.17.0 || >=22.9.0`. The backend declares Node `>=22.9.0` to make the supported runtime explicit.

## Maintenance

Re-run `npm audit`, `npm ci`, and `npm test` after dependency changes. Do not force the `tar` major upgrade without verifying the SQLite source-build path.
