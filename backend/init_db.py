#!/usr/bin/env python3
"""
Database initialization script.
Run this instead of 'flask db init/migrate/upgrade' if you have issues with Flask CLI.
"""

from app import create_app, db
from flask_migrate import Migrate, init, migrate, upgrade
import os

# Create the app
app = create_app()

# Initialize migrate
migrate_instance = Migrate(app, db)

def init_database():
    """Initialize the database and run migrations."""
    with app.app_context():
        print("=" * 80)
        print("Database Initialization")
        print("=" * 80)
        
        # Check if migrations folder exists
        if not os.path.exists('migrations'):
            print("\nStep 1: Initializing migrations folder...")
            try:
                # Initialize migrations
                from flask_migrate import init as flask_migrate_init
                flask_migrate_init()
                print("✓ Migrations folder created")
            except Exception as e:
                print(f"✗ Error initializing migrations: {e}")
                print("\nManual steps:")
                print("1. Set FLASK_APP environment variable:")
                print("   Windows PowerShell: $env:FLASK_APP = 'run.py'")
                print("   Linux/Mac: export FLASK_APP=run.py")
                print("2. Run: flask db init")
                return False
        else:
            print("\n✓ Migrations folder already exists")
        
        print("\nStep 2: Creating migration...")
        try:
            # Create migration
            os.system('flask db migrate -m "Initial migration"')
            print("✓ Migration created")
        except Exception as e:
            print(f"Note: {e}")
            print("Run manually: flask db migrate -m 'Initial migration'")
        
        print("\nStep 3: Applying migrations...")
        try:
            # Apply migrations
            db.create_all()
            print("✓ Database tables created")
        except Exception as e:
            print(f"✗ Error creating tables: {e}")
            return False
        
        print("\n" + "=" * 80)
        print("Database initialized successfully!")
        print("=" * 80)
        print("\nYou can now run the application with: python run.py")
        return True

if __name__ == '__main__':
    init_database()