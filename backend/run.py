#!/usr/bin/env python3
"""
Application entry point for the CrewAI Agent Management Platform.

This script creates and runs the Flask application.
"""

import os
from app import create_app

# Create the Flask application instance
app = create_app()

if __name__ == '__main__':
    # Get configuration from environment
    host = os.getenv('FLASK_HOST', '0.0.0.0')
    port = int(os.getenv('FLASK_PORT', 5000))
    debug = os.getenv('FLASK_ENV', 'development') == 'development'
    
    print("=" * 80)
    print("CrewAI Agent Management Platform")
    print("=" * 80)
    print(f"Environment: {os.getenv('FLASK_ENV', 'development')}")
    print(f"Running on: http://{host}:{port}")
    print(f"Debug mode: {debug}")
    print("=" * 80)
    
    # Run the application
    app.run(
        host=host,
        port=port,
        debug=debug
    )