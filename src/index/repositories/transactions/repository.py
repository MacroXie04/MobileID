from .queries import TransactionQueries


class TransactionRepository(TransactionQueries):
    """Data access for the MobileID-Transactions DynamoDB table."""
