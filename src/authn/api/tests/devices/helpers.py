from rest_framework_simplejwt.token_blacklist.models import (
    OutstandingToken,
)

from rest_framework_simplejwt.tokens import RefreshToken

from authn.api.webauthn.views.handlers.tokens import _ensure_outstanding_token

from authn.models import LoginAuditLog


class _DeviceTestMixin:
    """Shared helpers for device management tests."""

    def _create_session(
        self, user, user_agent="", ip_address="127.0.0.1", time_offset=None
    ):
        """
        Create a refresh token + OutstandingToken + LoginAuditLog entry
        simulating a login session.

        time_offset: timedelta to shift the OutstandingToken.created_at
            (used to make sessions distinguishable by iat).
        """
        refresh = RefreshToken.for_user(user)
        _ensure_outstanding_token(str(refresh))

        # Find the OutstandingToken just created
        token = OutstandingToken.objects.filter(user=user, jti=refresh["jti"]).first()

        # Shift created_at if requested (to simulate sessions from different times)
        if time_offset and token:
            OutstandingToken.objects.filter(pk=token.pk).update(
                created_at=token.created_at + time_offset
            )
            token.refresh_from_db()

        # Create a matching login audit log entry
        if token:
            LoginAuditLog.objects.create(
                user=user,
                username=user.username,
                ip_address=ip_address,
                user_agent=user_agent,
                success=True,
                created_at=token.created_at,
            )

        return refresh, token

    def _auth_with_session(self, client, refresh):
        """Authenticate the API client with the given refresh token's access token."""
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {refresh.access_token}")
