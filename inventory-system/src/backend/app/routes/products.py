from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from ..database.connection import get_db
from ..models.product import Product
from ..models.purchase_history import PurchaseHistory
from ..schemas import (
    Product as ProductSchema, 
    ProductCreate, 
    ProductUpdate,
    PaginationParams,
    PaginatedResponse
)
from ..utils.constants import DEFAULT_PAGE_SIZE
from ..utils.logging_config import logger, log_database_operation, log_business_logic, log_error
from ..services.rag_service import index_product_snapshot, delete_product_embeddings

router = APIRouter()
@router.get("/history/all", response_model=dict)
async def get_latest_purchase_history_all(
    page: int = Query(1, ge=1),
    size: int = Query(5, ge=1, le=100),
    start_date: Optional[str] = Query(None, description="ISO date/time start filter"),
    end_date: Optional[str] = Query(None, description="ISO date/time end filter"),
    product_name: Optional[str] = Query(None, description="Filter by product name contains"),
    db: Session = Depends(get_db)
):
    """Same as /history but avoids collision with /{product_name}."""
    query = db.query(PurchaseHistory)
    try:
        start_dt = datetime.fromisoformat(start_date) if start_date else None
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid start_date format. Use ISO 8601.")
    try:
        end_dt = datetime.fromisoformat(end_date) if end_date else None
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid end_date format. Use ISO 8601.")

    if start_dt is not None:
        query = query.filter(PurchaseHistory.created_at >= start_dt)
    if end_dt is not None:
        query = query.filter(PurchaseHistory.created_at <= end_dt)
    if product_name:
        query = query.filter(PurchaseHistory.product_name.contains(product_name))

    total = query.count()
    offset = (page - 1) * size
    rows = (
        query.order_by(PurchaseHistory.created_at.desc())
        .offset(offset)
        .limit(size)
        .all()
    )
    items = [
        {
            "id": r.id,
            "product_name": r.product_name,
            "quantity": r.quantity,
            "price": r.price,
            "note": r.note,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]
    pages = (total + size - 1) // size if size else 1
    return {"items": items, "total": total, "page": page, "size": size, "pages": pages}

@router.get("/", response_model=PaginatedResponse)
async def get_products(
    page: int = Query(1, ge=1),
    size: int = Query(DEFAULT_PAGE_SIZE, ge=1, le=100),
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """Get paginated list of products with optional filtering"""
    logger.info(
        "Getting products",
        page=page,
        size=size,
        search=search,
        category=category,
        status=status
    )
    
    try:
        query = db.query(Product)
        
        # Apply filters
        if search:
            query = query.filter(Product.Name.contains(search))
            log_business_logic("product_search", search_term=search)
        if category:
            query = query.filter(Product.Category == category)
            log_business_logic("product_filter", filter_type="category", value=category)
        if status:
            query = query.filter(Product.Status == status)
            log_business_logic("product_filter", filter_type="status", value=status)
        
        # Get total count
        total = query.count()
        log_database_operation("count", "products", total_count=total)
        
        # Apply pagination
        offset = (page - 1) * size
        products = query.offset(offset).limit(size).all()
        
        # Calculate pages
        pages = (total + size - 1) // size
        
        logger.info(
            "Products retrieved successfully",
            total_products=total,
            returned_count=len(products),
            page=page,
            pages=pages
        )
        
        # Convert products to dictionaries for the response
        product_dicts = []
        for product in products:
            product_dict = {
                "Name": product.Name,
                "Description": product.Description,
                "Place": product.Place,
                "Image_URL": product.Image_URL,
                "DataSheet_URL": product.DataSheet_URL,
                "Shop_4_Qty": product.Shop_4_Qty,
                "Store_1_Qty": product.Store_1_Qty,
                "Total_Qty": product.Total_Qty,
                "Current_QTY_Price": product.Current_QTY_Price,
                "Current_User_Price": product.Current_User_Price,
                "Category": product.Category,
                "Status": product.Status
            }
            product_dicts.append(product_dict)
            
        return PaginatedResponse(
            items=product_dicts,
            total=total,
            page=page,
            size=size,
            pages=pages
        )
        
    except Exception as e:
        log_error(e, "get_products", page=page, size=size, search=search)
        raise HTTPException(status_code=500, detail="Failed to retrieve products")

@router.get("/{product_name}", response_model=ProductSchema)
async def get_product(product_name: str, db: Session = Depends(get_db)):
    """Get a specific product"""
    product = db.query(Product).filter(Product.Name == product_name).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    return ProductSchema.from_orm(product)

@router.post("/", response_model=ProductSchema)
async def create_product(product: ProductCreate, db: Session = Depends(get_db)):
    """Create a new product"""
    # Check if product with same name already exists
    existing = db.query(Product).filter(Product.Name == product.Name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Product with this name already exists")
    
    # Normalize quantities (no negatives) and derive Total_Qty and Status
    shop_qty = max(0, product.Shop_4_Qty or 0)
    store_qty = max(0, product.Store_1_Qty or 0)
    total_qty = shop_qty + store_qty
    derived_status = "Active" if total_qty > 0 else "Inactive"

    db_product = Product(
        Name=product.Name,
        Description=product.Description,
        Place=product.Place,
        Image_URL=product.Image_URL,
        DataSheet_URL=product.DataSheet_URL,
        Shop_4_Qty=shop_qty,
        Store_1_Qty=store_qty,
        Total_Qty=total_qty,
        Current_QTY_Price=max(0, product.Current_QTY_Price or 0),
        Current_User_Price=max(0, product.Current_User_Price or 0),
        Category=product.Category,
        Status=derived_status
    )
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    try:
        index_product_snapshot(db_product)
    except Exception as e:
        logger.error(f"RAG index snapshot failed for product create: {e}")
    
    return ProductSchema.from_orm(db_product)

@router.put("/{product_name}", response_model=ProductSchema)
async def update_product(
    product_name: str, 
    product_update: ProductUpdate, 
    db: Session = Depends(get_db)
):
    """Update an existing product"""
    product = db.query(Product).filter(Product.Name == product_name).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Check for name conflicts if name is being updated
    if product_update.Name and product_update.Name != product.Name:
        existing = db.query(Product).filter(Product.Name == product_update.Name).first()
        if existing:
            raise HTTPException(status_code=400, detail="Product with this name already exists")
    
    # Update fields with validation: prevent negatives
    update_data = product_update.dict(exclude_unset=True)

    # Clamp negatives to zero if somehow passed
    numeric_fields = [
        "Shop_4_Qty",
        "Store_1_Qty",
        "Total_Qty",
        "Current_QTY_Price",
        "Current_User_Price",
    ]
    for nf in numeric_fields:
        if nf in update_data and update_data[nf] is not None:
            update_data[nf] = max(0, update_data[nf])

    for field, value in update_data.items():
        setattr(product, field, value)

    # Derive Total_Qty from location quantities and enforce Status based on total
    shop_qty = max(0, update_data.get("Shop_4_Qty", product.Shop_4_Qty) or 0)
    store_qty = max(0, update_data.get("Store_1_Qty", product.Store_1_Qty) or 0)
    product.Total_Qty = shop_qty + store_qty
    product.Status = "Active" if product.Total_Qty > 0 else "Inactive"

    # If Image_URL provided in update, it's already set above via setattr loop.
    
    db.commit()
    db.refresh(product)
    try:
        index_product_snapshot(product)
    except Exception as e:
        logger.error(f"RAG index snapshot failed for product update: {e}")
    
    return ProductSchema.from_orm(product)

@router.get("/{product_name}/history", response_model=List[dict])
async def get_purchase_history(product_name: str, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.Name == product_name).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    history = (
        db.query(PurchaseHistory)
        .filter(PurchaseHistory.product_name == product_name)
        .order_by(PurchaseHistory.created_at.desc())
        .all()
    )
    return [
        {
            "id": h.id,
            "product_name": h.product_name,
            "quantity": h.quantity,
            "price": h.price,
            "note": h.note,
            "created_at": h.created_at.isoformat() if h.created_at else None,
        }
        for h in history
    ]

@router.get("/history", response_model=dict)
async def get_latest_purchase_history(
    page: int = Query(1, ge=1),
    size: int = Query(5, ge=1, le=100),
    start_date: Optional[str] = Query(None, description="ISO date/time start filter"),
    end_date: Optional[str] = Query(None, description="ISO date/time end filter"),
    product_name: Optional[str] = Query(None, description="Filter by product name contains"),
    db: Session = Depends(get_db)
):
    """Get global purchase history ordered by latest, with pagination and optional date range."""
    query = db.query(PurchaseHistory)
    # Date filters if provided (parse ISO strings safely)
    try:
        start_dt = datetime.fromisoformat(start_date) if start_date else None
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid start_date format. Use ISO 8601.")
    try:
        end_dt = datetime.fromisoformat(end_date) if end_date else None
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid end_date format. Use ISO 8601.")

    if start_dt is not None:
        query = query.filter(PurchaseHistory.created_at >= start_dt)
    if end_dt is not None:
        query = query.filter(PurchaseHistory.created_at <= end_dt)
    if product_name:
        query = query.filter(PurchaseHistory.product_name.contains(product_name))

    total = query.count()
    offset = (page - 1) * size
    rows = (
        query.order_by(PurchaseHistory.created_at.desc())
        .offset(offset)
        .limit(size)
        .all()
    )
    items = [
        {
            "id": r.id,
            "product_name": r.product_name,
            "quantity": r.quantity,
            "price": r.price,
            "note": r.note,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]
    pages = (total + size - 1) // size if size else 1
    return {"items": items, "total": total, "page": page, "size": size, "pages": pages}

@router.post("/{product_name}/history", response_model=dict)
async def add_purchase_history(
    product_name: str,
    payload: dict,
    db: Session = Depends(get_db)
):
    product = db.query(Product).filter(Product.Name == product_name).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    quantity = payload.get("quantity")
    price = payload.get("price")
    note = payload.get("note")

    if not isinstance(quantity, int) or quantity <= 0:
        raise HTTPException(status_code=400, detail="quantity must be a positive integer")
    if not isinstance(price, int) or price < 0:
        raise HTTPException(status_code=400, detail="price must be a non-negative integer")

    history = PurchaseHistory(product_name=product_name, quantity=quantity, price=price, note=note)
    db.add(history)

    # Optionally update product quantities or prices here if desired
    db.commit()
    db.refresh(history)

    return {"id": history.id, "message": "History added"}

@router.delete("/{product_name}")
async def delete_product(product_name: str, db: Session = Depends(get_db)):
    """Delete a product"""
    product = db.query(Product).filter(Product.Name == product_name).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    db.delete(product)
    db.commit()
    try:
        delete_product_embeddings(product_name)
    except Exception as e:
        logger.error(f"RAG delete embeddings failed for product delete: {e}")
    
    return {"message": "Product deleted successfully"}

@router.get("/categories/list")
async def get_categories(db: Session = Depends(get_db)):
    """Get list of all product categories"""
    categories = db.query(Product.Category).filter(Product.Category.isnot(None)).distinct().all()
    return [cat[0] for cat in categories if cat[0]]

@router.get("/stats/summary")
async def get_product_stats(db: Session = Depends(get_db)):
    """Get product statistics summary"""
    total_products = db.query(Product).count()
    active_products = db.query(Product).filter(Product.Status == "Active").count()
    categories_count = db.query(Product.Category).filter(Product.Category.isnot(None)).distinct().count()
    
    return {
        "total_products": total_products,
        "active_products": active_products,
        "inactive_products": total_products - active_products,
        "categories_count": categories_count
    }