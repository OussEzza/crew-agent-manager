from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import create_access_token
from email_validator import validate_email, EmailNotValidError
from app import db
from app.models import User
from app.auth.utils import (
    generate_reset_token, 
    verify_reset_token,
    generate_verification_token,
    verify_verification_token
)
from app.auth.email_service import (
    send_verification_email,
    send_password_reset_email,
    mock_email_to_console
)
import os

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')


@auth_bp.route('/register', methods=['POST'])
def register():
    """
    Register a new user account and send verification email.
    
    Expected JSON:
        {
            "email": "user@example.com",
            "password": "securepassword"
        }
    """
    try:
        data = request.get_json()
        
        # Validate required fields
        if not data or not data.get('email') or not data.get('password'):
            return jsonify({'error': 'Email and password are required'}), 400
        
        email = data['email'].lower().strip()
        password = data['password']
        
        # Validate email format
        try:
            validate_email(email)
        except EmailNotValidError:
            return jsonify({'error': 'Invalid email format'}), 400
        
        # Validate password strength
        if len(password) < 8:
            return jsonify({'error': 'Password must be at least 8 characters long'}), 400
        
        # Check if user already exists
        existing_user = User.query.filter_by(email=email).first()
        if existing_user:
            return jsonify({'error': 'Email already registered'}), 400
        
        # Create new user (is_verified defaults to False)
        new_user = User(email=email)
        new_user.set_password(password)
        
        db.session.add(new_user)
        db.session.commit()
        
        # Generate verification token
        verification_token = generate_verification_token(new_user.email)
        
        # Check if real email sending is configured
        mail_configured = current_app.config.get('MAIL_USERNAME') and current_app.config.get('MAIL_PASSWORD')
        
        if mail_configured:
            # Send real email
            email_sent = send_verification_email(new_user.email, verification_token)
            if not email_sent:
                current_app.logger.warning(f'Failed to send verification email to: {new_user.email}')
        else:
            # Mock email - print to console
            frontend_url = os.getenv('FRONTEND_URL', 'http://localhost:3000')
            verification_url = f"{frontend_url}/verify-email?token={verification_token}"
            mock_email_to_console('verification', new_user.email, verification_url)
        
        current_app.logger.info(f'User registered: {new_user.email}')
        
        return jsonify({
            'message': 'User registered successfully. Please check your email to verify your account.',
            'user': new_user.to_dict(),
            'verification_required': True
        }), 201
        
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'Registration error: {str(e)}')
        return jsonify({'error': 'An error occurred during registration'}), 500


@auth_bp.route('/verify-email', methods=['POST'])
def verify_email():
    """
    Verify user's email address using the verification token.
    
    Expected JSON:
        {
            "token": "verification_token_here"
        }
    """
    try:
        data = request.get_json()
        
        if not data or not data.get('token'):
            return jsonify({'error': 'Verification token is required'}), 400
        
        token = data['token']
        
        # Verify token and extract email
        email = verify_verification_token(
            token,
            expiration=current_app.config.get('EMAIL_VERIFICATION_TOKEN_EXPIRES', 86400)
        )
        
        if not email:
            return jsonify({'error': 'Invalid or expired verification token'}), 400
        
        # Find user and verify email
        user = User.query.filter_by(email=email).first()
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        if user.is_verified:
            return jsonify({
                'message': 'Email is already verified',
                'user': user.to_dict()
            }), 200
        
        # Mark email as verified
        user.is_verified = True
        db.session.commit()
        
        current_app.logger.info(f'Email verified for: {user.email}')
        
        return jsonify({
            'message': 'Email verified successfully. You can now login.',
            'user': user.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'Email verification error: {str(e)}')
        return jsonify({'error': 'An error occurred during email verification'}), 500


@auth_bp.route('/resend-verification', methods=['POST'])
def resend_verification():
    """
    Resend verification email to user.
    
    Expected JSON:
        {
            "email": "user@example.com"
        }
    """
    try:
        data = request.get_json()
        
        if not data or not data.get('email'):
            return jsonify({'error': 'Email is required'}), 400
        
        email = data['email'].lower().strip()
        
        # Find user by email
        user = User.query.filter_by(email=email).first()
        
        # Always return success to prevent email enumeration
        if user and not user.is_verified:
            # Generate new verification token
            verification_token = generate_verification_token(user.email)
            
            # Check if real email sending is configured
            mail_configured = current_app.config.get('MAIL_USERNAME') and current_app.config.get('MAIL_PASSWORD')
            
            if mail_configured:
                # Send real email
                send_verification_email(user.email, verification_token)
            else:
                # Mock email - print to console
                frontend_url = os.getenv('FRONTEND_URL', 'http://localhost:3000')
                verification_url = f"{frontend_url}/verify-email?token={verification_token}"
                mock_email_to_console('verification resend', user.email, verification_url)
            
            current_app.logger.info(f'Verification email resent to: {user.email}')
        
        # Always return the same response
        return jsonify({
            'message': 'If the email exists and is not verified, a verification link has been sent'
        }), 200
        
    except Exception as e:
        current_app.logger.error(f'Resend verification error: {str(e)}')
        return jsonify({'error': 'An error occurred processing your request'}), 500


@auth_bp.route('/login', methods=['POST'])
def login():
    """
    Authenticate user and return JWT access token.
    
    Expected JSON:
        {
            "email": "user@example.com",
            "password": "securepassword"
        }
    """
    try:
        data = request.get_json()
        
        # Validate required fields
        if not data or not data.get('email') or not data.get('password'):
            return jsonify({'error': 'Email and password are required'}), 400
        
        email = data['email'].lower().strip()
        password = data['password']
        
        # Find user by email
        user = User.query.filter_by(email=email).first()
        
        # Verify credentials
        if not user or not user.check_password(password):
            return jsonify({'error': 'Invalid email or password'}), 401
        
        # Check if email verification is required
        require_verification = current_app.config.get('REQUIRE_EMAIL_VERIFICATION', True)
        
        if require_verification and not user.is_verified:
            return jsonify({
                'error': 'Email not verified',
                'message': 'Please verify your email address before logging in. Check your email for the verification link.',
                'email_verified': False
            }), 403
        
        # Generate JWT access token
        access_token = create_access_token(identity=str(user.id))
        
        current_app.logger.info(f'User logged in: {user.email}')
        
        return jsonify({
            'message': 'Login successful',
            'access_token': access_token,
            'user': user.to_dict()
        }), 200
        
    except Exception as e:
        current_app.logger.error(f'Login error: {str(e)}')
        return jsonify({'error': 'An error occurred during login'}), 500


@auth_bp.route('/forgot-password', methods=['POST'])
def forgot_password():
    """
    Generate password reset token and send reset email (mocked).
    
    Expected JSON:
        {
            "email": "user@example.com"
        }
    """
    try:
        data = request.get_json()
        
        if not data or not data.get('email'):
            return jsonify({'error': 'Email is required'}), 400
        
        email = data['email'].lower().strip()
        
        # Find user by email
        user = User.query.filter_by(email=email).first()
        
        # Always return success to prevent email enumeration
        # but only generate token if user exists
        if user:
            # Generate reset token
            token = generate_reset_token(user.email)
            
            # Check if real email sending is configured
            mail_configured = current_app.config.get('MAIL_USERNAME') and current_app.config.get('MAIL_PASSWORD')
            
            if mail_configured:
                # Send real email
                email_sent = send_password_reset_email(user.email, token)
                if not email_sent:
                    current_app.logger.warning(f'Failed to send reset email to: {user.email}')
            else:
                # Mock email - print to console
                frontend_url = os.getenv('FRONTEND_URL', 'http://localhost:3000')
                reset_url = f"{frontend_url}/reset-password?token={token}"
                mock_email_to_console('password reset', user.email, reset_url)
            
            current_app.logger.info(f'Password reset requested for: {user.email}')
        
        # Always return the same response to prevent user enumeration
        return jsonify({
            'message': 'If the email exists, a password reset link has been sent'
        }), 200
        
    except Exception as e:
        current_app.logger.error(f'Forgot password error: {str(e)}')
        return jsonify({'error': 'An error occurred processing your request'}), 500


@auth_bp.route('/reset-password', methods=['POST'])
def reset_password():
    """
    Reset user password using valid reset token.
    
    Expected JSON:
        {
            "token": "reset_token_here",
            "new_password": "newsecurepassword"
        }
    """
    try:
        data = request.get_json()
        
        if not data or not data.get('token') or not data.get('new_password'):
            return jsonify({'error': 'Token and new password are required'}), 400
        
        token = data['token']
        new_password = data['new_password']
        
        # Validate new password strength
        if len(new_password) < 8:
            return jsonify({'error': 'Password must be at least 8 characters long'}), 400
        
        # Verify token and extract email
        email = verify_reset_token(
            token,
            expiration=current_app.config.get('PASSWORD_RESET_TOKEN_EXPIRES', 3600)
        )
        
        if not email:
            return jsonify({'error': 'Invalid or expired reset token'}), 400
        
        # Find user and update password
        user = User.query.filter_by(email=email).first()
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Update password
        user.set_password(new_password)
        db.session.commit()
        
        current_app.logger.info(f'Password reset successful for: {user.email}')
        
        return jsonify({
            'message': 'Password reset successful. You can now login with your new password.'
        }), 200
        
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'Reset password error: {str(e)}')
        return jsonify({'error': 'An error occurred resetting your password'}), 500