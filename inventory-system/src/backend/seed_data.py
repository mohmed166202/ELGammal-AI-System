#!/usr/bin/env python3
"""
Seed the database with sample data for testing
"""

import sys
import os
from datetime import datetime

# Add the app directory to the path
sys.path.append(os.path.dirname(__file__))

from app.database.connection import get_db
from app.models.product import Product, Inventory, Pricing
from app.models.transaction import Transaction

def seed_database():
    """Add sample data to the database"""
    
    # Get database session
    db = next(get_db())
    
    try:
        # Check if data already exists
        existing_products = db.query(Product).count()
        if existing_products > 0:
            print(f"Database already has {existing_products} products. Skipping seed.")
            return
        
        print("Seeding database with sample data...")
        
        # Sample products
        sample_products = [
            {
                "name": "Laptop Computer",
                "description": "High-performance laptop for business use",
                "category": "Electronics",
                "status": "active"
            },
            {
                "name": "Office Chair",
                "description": "Ergonomic office chair with lumbar support",
                "category": "Furniture",
                "status": "active"
            },
            {
                "name": "Wireless Mouse",
                "description": "Bluetooth wireless mouse with precision tracking",
                "category": "Electronics",
                "status": "active"
            },
            {
                "name": "Desk Lamp",
                "description": "LED desk lamp with adjustable brightness",
                "category": "Furniture",
                "status": "active"
            },
            {
                "name": "Notebook Set",
                "description": "Set of 5 spiral-bound notebooks",
                "category": "Office Supplies",
                "status": "active"
            }
        ]
        
        # Create products
        created_products = []
        for product_data in sample_products:
            product = Product(**product_data)
            db.add(product)
            db.flush()  # Get the ID
            created_products.append(product)
        
        # Create inventory for each product
        for i, product in enumerate(created_products):
            inventory = Inventory(
                product_id=product.id,
                location=f"Warehouse A-{i+1}",
                quantity=50 + (i * 10)  # Varying quantities
            )
            db.add(inventory)
        
        # Create pricing for each product
        base_prices = [999.99, 299.99, 49.99, 79.99, 24.99]
        for i, product in enumerate(created_products):
            pricing = Pricing(
                product_id=product.id,
                date=datetime.now().date(),
                qty_price=base_prices[i] * 0.6,  # Cost price
                user_price=base_prices[i]  # Selling price
            )
            db.add(pricing)
        
        # Create some sample transactions
        sample_transactions = [
            {
                "product_id": created_products[0].id,
                "date": datetime.now(),
                "quantity": 5,
                "price": 999.99,
                "type": "purchase",
                "notes": "Initial stock purchase"
            },
            {
                "product_id": created_products[1].id,
                "date": datetime.now(),
                "quantity": 10,
                "price": 299.99,
                "type": "purchase",
                "notes": "Office furniture restock"
            },
            {
                "product_id": created_products[2].id,
                "date": datetime.now(),
                "quantity": -2,
                "price": 49.99,
                "type": "sale",
                "notes": "Customer sale"
            }
        ]
        
        for transaction_data in sample_transactions:
            transaction = Transaction(**transaction_data)
            db.add(transaction)
        
        # Commit all changes
        db.commit()
        
        print(f"✅ Successfully seeded database with:")
        print(f"   - {len(created_products)} products")
        print(f"   - {len(created_products)} inventory records")
        print(f"   - {len(created_products)} pricing records")
        print(f"   - {len(sample_transactions)} transactions")
        
    except Exception as e:
        print(f"❌ Error seeding database: {e}")
        db.rollback()
        raise
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
