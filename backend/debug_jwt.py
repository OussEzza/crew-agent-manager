from app import create_app
from flask_jwt_extended import create_access_token, decode_token
import os

app = create_app()

with app.app_context():
    print("=" * 80)
    print("JWT Configuration Debug")
    print("=" * 80)
    
    # Check configuration
    print(f"\nSECRET_KEY loaded: {bool(app.config.get('SECRET_KEY'))}")
    print(f"SECRET_KEY value: {app.config.get('SECRET_KEY')[:20]}...")
    print(f"JWT_SECRET_KEY loaded: {bool(app.config.get('JWT_SECRET_KEY'))}")
    print(f"JWT_SECRET_KEY value: {app.config.get('JWT_SECRET_KEY')[:20]}...")
    
    # Check CSRF settings
    print(f"\nJWT_COOKIE_CSRF_PROTECT: {app.config.get('JWT_COOKIE_CSRF_PROTECT', 'Not Set')}")
    print(f"JWT_CSRF_IN_COOKIES: {app.config.get('JWT_CSRF_IN_COOKIES', 'Not Set')}")
    
    # Test token creation and decoding
    print("\n" + "=" * 80)
    print("Testing Token Creation and Verification")
    print("=" * 80)
    
    try:
        # Create a test token
        test_token = create_access_token(identity=1)
        print(f"\n✅ Token created successfully")
        print(f"Token: {test_token[:50]}...")
        
        # Try to decode it
        decoded = decode_token(test_token)
        print(f"\n✅ Token decoded successfully")
        print(f"User ID (sub): {decoded['sub']}")
        
    except Exception as e:
        print(f"\n❌ Error: {e}")
    
    print("\n" + "=" * 80)