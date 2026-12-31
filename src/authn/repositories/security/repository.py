from .audit import AuditOperations
from .blacklist import BlacklistOperations
from .failed_logins import FailedLoginOperations


class SecurityRepository(BlacklistOperations, FailedLoginOperations, AuditOperations):
    """Data access for the MobileID-AuthSecurity DynamoDB table."""
