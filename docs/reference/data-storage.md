## Data Storage

### SQL

SQL is required for the current runtime. It stores:

- Django users and groups.
- Django admin state.
- Sessions.
- Simple JWT outstanding and blacklisted refresh tokens.
- `authn.UserProfile`.
- `authn.LoginAuditLog`.
- `authn.FailedLoginAttempt`.
- `authn.AccessTokenBlacklist`.
- Legacy relational `index` models that remain represented in migrations.

Tests use an in-memory SQLite database through the custom test runner.
Development and production can use PostgreSQL or MySQL through `DATABASE_URL_*`
or the legacy discrete database variables.

### DynamoDB

DynamoDB is required for barcode and related operational data. Table names are
derived from `DYNAMODB_TABLE_PREFIX`.

Required hybrid-mode tables:

- `Barcodes`: user-owned barcode records, denormalized profile fields, sharing
  flags, usage counters, and uniqueness lock items.
- `Transactions`: barcode usage transactions.
- `UserSettings`: one settings item per user for active barcode, camera/scanner
  options, and pull settings.
- `AuthSecurity`: security events/state used by auth support logic.

Additional table creation support exists for future or broader DynamoDB-backed
flows:

- `Users`
- `UserProfiles`
- `WebAuthnCredentials`
- `AdminAudit`
- `AdminOtp`

Important indexes:

- `BarcodeValueIndex`: look up barcode records by barcode value.
- `SharedBarcodeTypeIndex`: query recent shared dynamic barcode records.
- `BarcodeTransactionIndex`: query transactions by barcode UUID and time.
- `EntityTypeIndex`: query auth security records by type and creation time.
