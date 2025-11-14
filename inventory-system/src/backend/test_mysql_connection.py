#!/usr/bin/env python3
"""
Test script to verify MySQL connection and database setup.
"""

import sys
import os

# Add the current directory to the path
sys.path.append(os.path.dirname(__file__))

try:
    from config import settings
    from app.database.connection import engine, get_db
    from sqlalchemy import text
    print("✅ All imports successful")
except ImportError as e:
    print(f"❌ Import error: {e}")
    sys.exit(1)

def test_connection():
    """Test MySQL connection"""
    try:
        with engine.connect() as connection:
            result = connection.execute(text("SELECT 1 as test"))
            print("✅ MySQL connection successful")
            return True
    except Exception as e:
        print(f"❌ MySQL connection failed: {e}")
        return False

def test_database_exists():
    """Test if the database exists"""
    try:
        with engine.connect() as connection:
            result = connection.execute(text("SELECT DATABASE()"))
            db_name = result.fetchone()[0]
            print(f"✅ Connected to database: {db_name}")
            return True
    except Exception as e:
        print(f"❌ Database check failed: {e}")
        return False

def test_table_exists():
    """Test if the inventory_sample table exists"""
    try:
        with engine.connect() as connection:
            result = connection.execute(text("SHOW TABLES LIKE 'inventory_sample'"))
            table_exists = result.fetchone() is not None
            if table_exists:
                print("✅ Table 'inventory_sample' exists")
            else:
                print("❌ Table 'inventory_sample' does not exist")
            return table_exists
    except Exception as e:
        print(f"❌ Table check failed: {e}")
        return False

def test_table_structure():
    """Test the table structure"""
    try:
        with engine.connect() as connection:
            result = connection.execute(text("DESCRIBE inventory_sample"))
            columns = result.fetchall()
            print("✅ Table structure:")
            for column in columns:
                print(f"  - {column[0]} ({column[1]})")
            return True
    except Exception as e:
        print(f"❌ Table structure check failed: {e}")
        return False

if __name__ == "__main__":
    print("🧪 Testing MySQL connection and database setup...")
    print(f"Database URL: {settings.database_url}")
    print("-" * 50)
    
    # Test connection
    if not test_connection():
        print("❌ Connection test failed. Exiting.")
        sys.exit(1)
    
    # Test database exists
    if not test_database_exists():
        print("❌ Database test failed. Exiting.")
        sys.exit(1)
    
    # Test table exists
    if not test_table_exists():
        print("❌ Table test failed. Run create_database.py first.")
        sys.exit(1)
    
    # Test table structure
    if not test_table_structure():
        print("❌ Table structure test failed. Exiting.")
        sys.exit(1)
    
    print("-" * 50)
    print("🎉 All tests passed! MySQL setup is working correctly.")
