## What MobileID Does

MobileID lets users register for an account, wait for admin activation, manage a
profile, add barcode records, generate mobile barcode payloads, share dynamic
barcodes, and view/manage authenticated browser sessions.

Core product capabilities:

- Account registration with pending admin activation.
- Cookie-based JWT login, refresh, logout, and CSRF protection.
- Profile retrieval and update, including avatar upload and Base64 avatar
  storage.
- Barcode dashboard for selecting active barcodes, toggling scanner settings,
  configuring barcode pull behavior, and managing barcode records.
- Dynamic barcode generation with profile add-ons.
- HTML transfer flow for importing dynamic barcode/profile data.
- Shared dynamic barcode pool with bounded DynamoDB reads.
- Device/session listing and revocation.
- Health, readiness, liveness, and OpenAPI endpoints for production operations.
