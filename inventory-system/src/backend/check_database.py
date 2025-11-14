#!/usr/bin/env python3
"""
Script to check the existing MySQL database configuration for the inventory system.
This script verifies that your existing database is properly configured.
"""

import pymysql
from sqlalchemy import create_engine, text
from config import settings
import sys

def check_database_exists():
    """Check if the inventory_sample database exists."""
    try:
        # Connect to MySQL server (without specifying database)
        # Get password from environment variable for security
        import os
        db_password = os.getenv('MYSQL_PASSWORD', '')
        if not db_password:
            print("❌ MYSQL_PASSWORD environment variable not set")
            return False
            
        connection = pymysql.connect(
            host=os.getenv('MYSQL_HOST', 'localhost'),
            user=os.getenv('MYSQL_USER', 'root'),
            password=db_password,
            port=int(os.getenv('MYSQL_PORT', '3306')),
            charset='utf8mb4'
        )
        
        with connection.cursor() as cursor:
            # Check if database exists
            cursor.execute("SHOW DATABASES LIKE 'elgammal'")
            result = cursor.fetchone()
            if result:
                print("✅ Database 'elgammal' exists")
            else:
                print("❌ Database 'elgammal' does not exist. Please create it first.")
                return False
            
        connection.close()
        return True
        
    except Exception as e:
        print(f"❌ Error checking database: {e}")
        return False

def check_tables_exist():
    """Check if required tables exist in the database."""
    try:
        # Create engine with the database URL
        engine = create_engine(settings.database_url)
        
        with engine.connect() as connection:
            # Check if inventory_sample table exists
            result = connection.execute(text("SHOW TABLES LIKE 'inventory_sample'"))
            inventory_table_exists = result.fetchone() is not None
            
            if inventory_table_exists:
                print("✅ Table 'inventory_sample' exists")
                
                # Check table structure
                result = connection.execute(text("DESCRIBE inventory_sample"))
                columns = result.fetchall()
                print("📋 Table structure:")
                for column in columns:
                    print(f"  - {column[0]} ({column[1]})")
            else:
                print("❌ Table 'inventory_sample' does not exist")
                return False
            
            # Check if users table exists (for authentication)
            result = connection.execute(text("SHOW TABLES LIKE 'users'"))
            users_table_exists = result.fetchone() is not None
            
            if users_table_exists:
                print("✅ Table 'users' exists")
            else:
                print("⚠️  Table 'users' does not exist (will be created if needed)")
        
        return True
        
    except Exception as e:
        print(f"❌ Error checking tables: {e}")
        return False

def verify_connection():
    """Verify the database connection."""
    try:
        engine = create_engine(settings.database_url)
        with engine.connect() as connection:
            result = connection.execute(text("SELECT 1"))
            print("✅ Database connection verified")
            return True
    except Exception as e:
        print(f"❌ Database connection failed: {e}")
        return False

def check_sample_data():
    """Check if there's any sample data in the inventory_sample table."""
    try:
        engine = create_engine(settings.database_url)
        with engine.connect() as connection:
            result = connection.execute(text("SELECT COUNT(*) FROM inventory_sample"))
            count = result.fetchone()[0]
            print(f"📊 Found {count} records in inventory_sample table")
            return True
    except Exception as e:
        print(f"❌ Error checking sample data: {e}")
        return False

if __name__ == "__main__":
    print("🔍 Checking existing MySQL database configuration...")
    print(f"Database URL: {settings.database_url}")
    print("-" * 50)
    
    # Step 1: Check if database exists
    if not check_database_exists():
        print("❌ Database check failed. Please ensure the database exists.")
        sys.exit(1)
    
    # Step 2: Check if tables exist
    if not check_tables_exist():
        print("❌ Table check failed. Please ensure the inventory_sample table exists.")
        sys.exit(1)
    
    # Step 3: Verify connection
    if not verify_connection():
        print("❌ Database connection verification failed. Exiting.")
        sys.exit(1)
    
    # Step 4: Check for sample data
    check_sample_data()
    
    print("-" * 50)
    print("🎉 Database configuration verified successfully!")
    print("Your existing MySQL database is ready to use with the inventory system.")
    print("You can now run the FastAPI application.")