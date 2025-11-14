from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func, text
from typing import Dict, Any
import csv
import io
import shutil
import os
from datetime import datetime
from ..database.connection import get_db
from ..models.product import Product
from ..utils.logging_config import logger, log_business_logic, log_file_operation
from ..models.user import User
from passlib.context import CryptContext

router = APIRouter()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

@router.get("/dashboard")
async def get_dashboard_stats(db: Session = Depends(get_db)):
    """Get comprehensive dashboard statistics"""
    try:
        # Product statistics
        total_products = db.query(Product).count()
        active_products = db.query(Product).filter(Product.Status == "Active").count()
        categories_count = db.query(Product.Category).filter(Product.Category.isnot(None)).distinct().count()
        
        # Inventory statistics
        total_quantity = db.query(func.sum(Product.Total_Qty)).scalar() or 0
        
        # Category breakdown
        category_stats = db.query(
            Product.Category,
            func.count(Product.id).label('count'),
            func.sum(Product.Total_Qty).label('total_qty')
        ).filter(Product.Category.isnot(None)).group_by(Product.Category).all()
        
        # Low stock products (assuming less than 10 is low stock)
        low_stock_products = db.query(Product).filter(Product.Total_Qty < 10).count()
        
        return {
            "products": {
                "total": total_products,
                "active": active_products,
                "categories": categories_count
            },
            "inventory": {
                "total_quantity": total_quantity,
                "low_stock_items": low_stock_products
            },
            "categories": [
                {
                    "name": stat.Category,
                    "count": stat.count,
                    "total_quantity": stat.total_qty or 0
                }
                for stat in category_stats
            ]
        }
        
    except Exception as e:
        logger.error(f"Error getting dashboard stats: {e}")
        raise HTTPException(status_code=500, detail="Failed to get dashboard statistics")

@router.get("/export/csv")
async def export_products_csv(db: Session = Depends(get_db)):
    """Export all products to CSV"""
    try:
        products = db.query(Product).all()
        
        # Create CSV in memory
        output = io.StringIO()
        writer = csv.writer(output)
        
        # Write header
        writer.writerow([
            'Name', 'Description', 'Place', 'Shop_4_Qty', 'Store_1_Qty', 
            'Total_Qty', 'Current_QTY_Price', 'Current_User_Price', 
            'Category', 'Status'
        ])
        
        # Write data
        for product in products:
            writer.writerow([
                product.Name,
                product.Description,
                product.Place,
                product.Shop_4_Qty,
                product.Store_1_Qty,
                product.Total_Qty,
                product.Current_QTY_Price,
                product.Current_User_Price,
                product.Category,
                product.Status
            ])
        
        output.seek(0)
        
        # Create response
        response = StreamingResponse(
            io.BytesIO(output.getvalue().encode('utf-8')),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=products_export.csv"}
        )
        
        log_file_operation("export", "products", "csv", len(products))
        return response
        
    except Exception as e:
        logger.error(f"Error exporting products: {e}")
        raise HTTPException(status_code=500, detail="Failed to export products")

@router.post("/backup")
async def create_backup(db: Session = Depends(get_db)):
    """Create a backup of the database"""
    try:
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        backup_filename = f"inventory_backup_{timestamp}.csv"
        
        # Export all products
        products = db.query(Product).all()
        
        # Create backup directory if it doesn't exist
        backup_dir = "backups"
        os.makedirs(backup_dir, exist_ok=True)
        
        backup_path = os.path.join(backup_dir, backup_filename)
        
        with open(backup_path, 'w', newline='', encoding='utf-8') as csvfile:
            writer = csv.writer(csvfile)
            
            # Write header
            writer.writerow([
                'Name', 'Description', 'Place', 'Shop_4_Qty', 'Store_1_Qty', 
                'Total_Qty', 'Current_QTY_Price', 'Current_User_Price', 
                'Category', 'Status'
            ])
            
            # Write data
            for product in products:
                writer.writerow([
                    product.Name,
                    product.Description,
                    product.Place,
                    product.Shop_4_Qty,
                    product.Store_1_Qty,
                    product.Total_Qty,
                    product.Current_QTY_Price,
                    product.Current_User_Price,
                    product.Category,
                    product.Status
                ])
        
        log_file_operation("backup", "database", backup_filename, len(products))
        
        return {
            "message": "Backup created successfully",
            "filename": backup_filename,
            "path": backup_path,
            "records": len(products)
        }
        
    except Exception as e:
        logger.error(f"Error creating backup: {e}")
        raise HTTPException(status_code=500, detail="Failed to create backup")

# --- Users Management ---
@router.get("/users")
async def list_users(db: Session = Depends(get_db)):
    users = db.query(User).all()
    return [
        {
            "id": u.id,
            "username": u.username,
            "email": u.email,
            "is_active": u.is_active,
            "is_admin": u.is_admin,
            "role": u.role,
            "created_at": u.created_at,
            "updated_at": u.updated_at,
        }
        for u in users
    ]

@router.post("/users")
async def create_user(payload: Dict[str, Any], db: Session = Depends(get_db)):
    username = (payload.get("username") or "").strip()
    email = (payload.get("email") or "").strip()
    password = payload.get("password")
    role = (payload.get("role") or "").strip() or None
    is_admin = bool(payload.get("is_admin", False))
    is_active = bool(payload.get("is_active", True))
    if not username or not email or not password:
        raise HTTPException(status_code=400, detail="username, email and password are required")
    if role and role not in ["admin", "pill_entry", "sales_man"]:
        raise HTTPException(status_code=400, detail="Invalid role")
    if db.query(User).filter((User.username==username) | (User.email==email)).first():
        raise HTTPException(status_code=409, detail="User with same username or email exists")
    user = User(
        username=username,
        email=email,
        hashed_password=pwd_context.hash(password),
        is_active=is_active,
        is_admin=is_admin or role=="admin",
        role=role or ("admin" if is_admin else None),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"id": user.id}

@router.put("/users/{user_id}")
async def update_user(user_id: int, payload: Dict[str, Any], db: Session = Depends(get_db)):
    user = db.query(User).get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if "username" in payload and payload["username"]:
        user.username = payload["username"].strip()
    if "email" in payload and payload["email"]:
        user.email = payload["email"].strip()
    if "password" in payload and payload["password"]:
        user.hashed_password = pwd_context.hash(payload["password"])
    if "is_active" in payload:
        user.is_active = bool(payload["is_active"])
    if "is_admin" in payload:
        user.is_admin = bool(payload["is_admin"]) or (payload.get("role") == "admin")
    if "role" in payload:
        role = payload["role"] or None
        if role and role not in ["admin", "pill_entry", "sales_man"]:
            raise HTTPException(status_code=400, detail="Invalid role")
        user.role = role
        if role == "admin":
            user.is_admin = True
    db.commit()
    return {"status": "ok"}

@router.delete("/users/{user_id}")
async def delete_user(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    db.delete(user)
    db.commit()
    return {"status": "deleted"}