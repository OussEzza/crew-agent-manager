from itsdangerous import URLSafeTimedSerializer
from flask import current_app


def generate_reset_token(email):
    """
    Generate a secure password reset token for the given email.
    
    Args:
        email (str): User's email address
        
    Returns:
        str: Secure token that expires after configured time
    """
    serializer = URLSafeTimedSerializer(current_app.config['SECRET_KEY'])
    return serializer.dumps(email, salt='password-reset-salt')


def verify_reset_token(token, expiration=3600):
    """
    Verify a password reset token and extract the email.
    
    Args:
        token (str): The reset token to verify
        expiration (int): Token expiration time in seconds (default: 3600 = 1 hour)
        
    Returns:
        str or None: Email address if token is valid, None otherwise
    """
    serializer = URLSafeTimedSerializer(current_app.config['SECRET_KEY'])
    try:
        email = serializer.loads(
            token,
            salt='password-reset-salt',
            max_age=expiration
        )
        return email
    except Exception:
        # Token is invalid or expired
        return None


def generate_verification_token(email):
    """
    Generate a secure email verification token.
    
    Args:
        email (str): User's email address
        
    Returns:
        str: Secure token that expires after configured time
    """
    serializer = URLSafeTimedSerializer(current_app.config['SECRET_KEY'])
    return serializer.dumps(email, salt='email-verification-salt')


def verify_verification_token(token, expiration=86400):
    """
    Verify an email verification token and extract the email.
    
    Args:
        token (str): The verification token to verify
        expiration (int): Token expiration time in seconds (default: 86400 = 24 hours)
        
    Returns:
        str or None: Email address if token is valid, None otherwise
    """
    serializer = URLSafeTimedSerializer(current_app.config['SECRET_KEY'])
    try:
        email = serializer.loads(
            token,
            salt='email-verification-salt',
            max_age=expiration
        )
        return email
    except Exception:
        # Token is invalid or expired
        return None