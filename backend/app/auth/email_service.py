from flask import current_app, render_template_string
from flask_mail import Message
from app import mail
import os


def send_email(to, subject, body_text, body_html=None):
    """
    Send an email using Flask-Mail.
    
    Args:
        to (str): Recipient email address
        subject (str): Email subject
        body_text (str): Plain text body
        body_html (str): HTML body (optional)
        
    Returns:
        bool: True if email sent successfully, False otherwise
    """
    try:
        msg = Message(
            subject=subject,
            recipients=[to],
            body=body_text,
            html=body_html,
            sender=current_app.config.get('MAIL_DEFAULT_SENDER')
        )
        
        mail.send(msg)
        current_app.logger.info(f'Email sent successfully to: {to}')
        return True
        
    except Exception as e:
        current_app.logger.error(f'Failed to send email to {to}: {str(e)}')
        return False


def send_verification_email(user_email, verification_token):
    """
    Send email verification link to user.
    
    Args:
        user_email (str): User's email address
        verification_token (str): Verification token
        
    Returns:
        bool: True if email sent successfully
    """
    # Get frontend URL from environment or use default
    frontend_url = os.getenv('FRONTEND_URL', 'http://localhost:3000')
    verification_url = f"{frontend_url}/verify-email?token={verification_token}"
    
    subject = "Verify Your Email Address - CrewAI Platform"
    
    # Plain text version
    body_text = f"""
Welcome to CrewAI Agent Management Platform!

Please verify your email address by clicking the link below:

{verification_url}

This link will expire in 24 hours.

If you didn't create an account, please ignore this email.

Best regards,
CrewAI Team
"""
    
    # HTML version
    body_html = f"""
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
        }}
        .container {{
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
        }}
        .header {{
            background-color: #4F46E5;
            color: white;
            padding: 30px;
            text-align: center;
            border-radius: 5px 5px 0 0;
        }}
        .content {{
            background-color: #f9fafb;
            padding: 30px;
            border: 1px solid #e5e7eb;
        }}
        .button {{
            display: inline-block;
            padding: 12px 30px;
            background-color: #4F46E5;
            color: white;
            text-decoration: none;
            border-radius: 5px;
            margin: 20px 0;
        }}
        .footer {{
            text-align: center;
            padding: 20px;
            color: #6b7280;
            font-size: 12px;
        }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Welcome to CrewAI!</h1>
        </div>
        <div class="content">
            <h2>Verify Your Email Address</h2>
            <p>Thank you for registering with CrewAI Agent Management Platform.</p>
            <p>Please verify your email address by clicking the button below:</p>
            <center>
                <a href="{verification_url}" class="button">Verify Email Address</a>
            </center>
            <p>Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #4F46E5;">{verification_url}</p>
            <p><strong>This link will expire in 24 hours.</strong></p>
            <p>If you didn't create an account, please ignore this email.</p>
        </div>
        <div class="footer">
            <p>© 2024 CrewAI Agent Management Platform. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
"""
    
    return send_email(user_email, subject, body_text, body_html)


def send_password_reset_email(user_email, reset_token):
    """
    Send password reset link to user.
    
    Args:
        user_email (str): User's email address
        reset_token (str): Password reset token
        
    Returns:
        bool: True if email sent successfully
    """
    # Get frontend URL from environment or use default
    frontend_url = os.getenv('FRONTEND_URL', 'http://localhost:3000')
    reset_url = f"{frontend_url}/reset-password?token={reset_token}"
    
    subject = "Password Reset Request - CrewAI Platform"
    
    # Plain text version
    body_text = f"""
You have requested to reset your password for CrewAI Agent Management Platform.

Click the link below to reset your password:

{reset_url}

This link will expire in 1 hour.

If you didn't request a password reset, please ignore this email. Your password will remain unchanged.

Best regards,
CrewAI Team
"""
    
    # HTML version
    body_html = f"""
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
        }}
        .container {{
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
        }}
        .header {{
            background-color: #4F46E5;
            color: white;
            padding: 30px;
            text-align: center;
            border-radius: 5px 5px 0 0;
        }}
        .content {{
            background-color: #f9fafb;
            padding: 30px;
            border: 1px solid #e5e7eb;
        }}
        .button {{
            display: inline-block;
            padding: 12px 30px;
            background-color: #DC2626;
            color: white;
            text-decoration: none;
            border-radius: 5px;
            margin: 20px 0;
        }}
        .footer {{
            text-align: center;
            padding: 20px;
            color: #6b7280;
            font-size: 12px;
        }}
        .warning {{
            background-color: #FEF3C7;
            border-left: 4px solid #F59E0B;
            padding: 15px;
            margin: 20px 0;
        }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Password Reset Request</h1>
        </div>
        <div class="content">
            <h2>Reset Your Password</h2>
            <p>We received a request to reset your password for your CrewAI account.</p>
            <p>Click the button below to reset your password:</p>
            <center>
                <a href="{reset_url}" class="button">Reset Password</a>
            </center>
            <p>Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #4F46E5;">{reset_url}</p>
            <p><strong>This link will expire in 1 hour.</strong></p>
            <div class="warning">
                <strong>⚠️ Security Notice:</strong><br>
                If you didn't request a password reset, please ignore this email. Your password will remain unchanged.
            </div>
        </div>
        <div class="footer">
            <p>© 2024 CrewAI Agent Management Platform. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
"""
    
    return send_email(user_email, subject, body_text, body_html)


def mock_email_to_console(email_type, recipient, url):
    """
    Print email to console for development/testing.
    
    Args:
        email_type (str): Type of email (verification, reset)
        recipient (str): Recipient email
        url (str): Action URL
    """
    print("=" * 80)
    print(f"📧 MOCK EMAIL - {email_type.upper()}")
    print("=" * 80)
    print(f"To: {recipient}")
    print(f"Subject: {email_type.title()} - CrewAI Platform")
    print(f"\nAction URL:")
    print(f"{url}")
    print(f"\nNote: This is a mock email. Configure MAIL_* settings in .env to send real emails.")
    print("=" * 80)