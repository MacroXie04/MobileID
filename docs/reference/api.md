## API Reference

All endpoints are rooted at the backend origin, for example
`http://localhost:8000`. Most application endpoints require authentication.

### Health And Schema

| Method | Path            | Auth | Description                                                              |
| ------ | --------------- | ---- | ------------------------------------------------------------------------ |
| `GET`  | `/health/`      | No   | Human and monitoring health response with dependency status.             |
| `GET`  | `/readyz/`      | No   | Readiness probe. Returns 503 when required dependencies are unavailable. |
| `GET`  | `/livez/`       | No   | Process liveness probe.                                                  |
| `GET`  | `/openapi.json` | No   | Generated OpenAPI schema.                                                |

### Authentication And Profile

| Method | Path                                | Auth | Description                                                  |
| ------ | ----------------------------------- | ---- | ------------------------------------------------------------ |
| `GET`  | `/authn/csrf/`                      | No   | Sets/returns CSRF token for browser clients.                 |
| `POST` | `/authn/register/`                  | No   | Registers a new inactive user profile.                       |
| `POST` | `/authn/login/`                     | No   | Logs in with username/password and sets JWT cookies.         |
| `POST` | `/authn/token/`                     | No   | Legacy token obtain endpoint that also sets cookies.         |
| `POST` | `/authn/token/refresh/`             | No   | Refreshes JWT cookies from cookie or request body.           |
| `POST` | `/authn/logout/`                    | Yes  | Blacklists the refresh token best-effort and clears cookies. |
| `GET`  | `/authn/user_info/`                 | Yes  | Returns username, profile summary, and activation state.     |
| `GET`  | `/authn/user_img/`                  | Yes  | Returns the authenticated user's avatar image.               |
| `GET`  | `/authn/profile/`                   | Yes  | Returns full editable profile fields.                        |
| `PUT`  | `/authn/profile/`                   | Yes  | Updates name, information ID, or Base64 avatar.              |
| `POST` | `/authn/profile/avatar/`            | Yes  | Uploads avatar file under the `avatar` multipart field.      |
| `GET`  | `/authn/devices/`                   | Yes  | Lists outstanding authenticated device sessions.             |
| `POST` | `/authn/devices/<token_id>/revoke/` | Yes  | Revokes one device/session.                                  |
| `POST` | `/authn/devices/revoke-all/`        | Yes  | Revokes all other device sessions.                           |

Registration payload:

```json
{
  "username": "student@example.com",
  "password1": "long-secure-password",
  "password2": "long-secure-password",
  "name": "Student Name",
  "user_profile_img_base64": "optional-base64-avatar"
}
```

Successful registration creates an inactive account. An admin must activate the
user before activation-protected routes can be used.

Profile update payload:

```json
{
  "name": "Student Name",
  "information_id": "123456789",
  "user_profile_img_base64": "optional-base64-avatar"
}
```

### Barcode And Dashboard

| Method   | Path                         | Auth | Description                                                              |
| -------- | ---------------------------- | ---- | ------------------------------------------------------------------------ |
| `POST`   | `/generate_barcode/`         | Yes  | Generates or refreshes the user's active barcode payload.                |
| `GET`    | `/active_profile/`           | Yes  | Returns profile info associated with the active barcode.                 |
| `GET`    | `/barcode_dashboard/`        | Yes  | Returns user barcode settings, pull settings, and dashboard barcodes.    |
| `POST`   | `/barcode_dashboard/`        | Yes  | Updates barcode, profile association, scanner, camera, or pull settings. |
| `PUT`    | `/barcode_dashboard/`        | Yes  | Creates a barcode from a raw barcode value.                              |
| `PATCH`  | `/barcode_dashboard/`        | Yes  | Updates barcode sharing or daily usage limit.                            |
| `DELETE` | `/barcode_dashboard/`        | Yes  | Deletes an owned `DynamicBarcode` or `Others` barcode.                   |
| `POST`   | `/dynamic_barcode/`          | Yes  | Creates a dynamic barcode with profile fields.                           |
| `POST`   | `/transfer_dynamic_barcode/` | Yes  | Parses HTML and creates a dynamic barcode with profile fields.           |

Dashboard response shape:

```json
{
  "settings": {
    "barcode": "barcode-uuid-or-null",
    "associate_user_profile_with_barcode": false,
    "scanner_detection_enabled": false,
    "prefer_front_camera": true,
    "barcode_choices": [],
    "field_states": {
      "associate_user_profile_disabled": false,
      "barcode_disabled": false
    }
  },
  "pull_settings": {
    "pull_setting": "Disable",
    "gender_setting": "Unknow"
  },
  "barcodes": []
}
```

Dashboard settings update payload:

```json
{
  "barcode": "barcode-uuid",
  "associate_user_profile_with_barcode": true,
  "scanner_detection_enabled": true,
  "prefer_front_camera": true,
  "pull_settings": {
    "pull_setting": "Disable",
    "gender_setting": "Unknow"
  }
}
```

Barcode creation payload:

```json
{
  "barcode": "12345678901234"
}
```

Dynamic barcode with profile payload:

```json
{
  "barcode": "12345678901234",
  "name": "Student Name",
  "information_id": "123456789",
  "gender": "Unknow",
  "avatar": "optional-base64-avatar"
}
```

Transfer payload:

```json
{
  "html": "<html>source page content</html>"
}
```

Barcode rules:

- A raw 28-digit numeric barcode is stored as a `DynamicBarcode` using the last
  14 digits.
- A dynamic barcode with profile data must be exactly 14 numeric digits.
- Non-28-digit values created through the dashboard are stored as `Others`.
- Barcode values are globally unique through a DynamoDB uniqueness lock item.
- Only owned `DynamicBarcode` and `Others` records can be deleted.
- Shared dynamic barcodes can appear in another user's dashboard choices.
- When pull settings are enabled, direct barcode selection is disabled and the
  active barcode may be selected from the shared pool.
