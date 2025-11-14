from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional
from datetime import datetime
from ..database.connection import get_db
from ..models.invoice import Invoice, InvoiceItem
from ..models.product import Product

router = APIRouter()

@router.post("/", response_model=dict)
async def create_invoice(payload: dict, db: Session = Depends(get_db)):
    sales_man = payload.get("sales_man")
    note = payload.get("note")
    items = payload.get("items") or []
    if not isinstance(items, list) or len(items) == 0:
        raise HTTPException(status_code=400, detail="Invoice must contain at least one item")

    # Validate items and compute total; also validate stock availability first
    total = 0
    products_map = {}
    for it in items:
        name = it.get("product_name")
        qty = it.get("quantity")
        price = it.get("price")
        if not name or not isinstance(qty, int) or qty <= 0 or not isinstance(price, int) or price < 0:
            raise HTTPException(status_code=400, detail="Invalid item in invoice")
        # Ensure product exists
        prod = products_map.get(name) or db.query(Product).filter(Product.Name == name).first()
        if not prod:
            raise HTTPException(status_code=404, detail=f"Product not found: {name}")
        products_map[name] = prod
        available_total = max(0, (prod.Total_Qty or 0))
        if available_total < qty:
            raise HTTPException(status_code=400, detail=f"Insufficient stock for {name}. Available {available_total}, requested {qty}")
        total += qty * price

    inv = Invoice(sales_man=sales_man, note=note, total=total)
    db.add(inv)
    db.flush()

    # Create items and decrement stock per product (prefer Shop_4_Qty then Store_1_Qty)
    for it in items:
        name = it["product_name"]
        qty = int(it["quantity"])  # already validated
        price = int(it["price"])    # already validated
        db.add(InvoiceItem(invoice_id=inv.id, product_name=name, quantity=qty, price=price))

        prod = products_map[name]
        shop_qty = max(0, prod.Shop_4_Qty or 0)
        store_qty = max(0, prod.Store_1_Qty or 0)
        remaining = qty
        deduct_shop = min(shop_qty, remaining)
        shop_qty -= deduct_shop
        remaining -= deduct_shop
        if remaining > 0:
            deduct_store = min(store_qty, remaining)
            store_qty -= deduct_store
            remaining -= deduct_store
        # Update product quantities and status
        prod.Shop_4_Qty = shop_qty
        prod.Store_1_Qty = store_qty
        prod.Total_Qty = max(0, shop_qty + store_qty)
        prod.Status = "Active" if prod.Total_Qty > 0 else "Inactive"

    db.commit()
    db.refresh(inv)
    return {"id": inv.id, "total": inv.total}

@router.get("/", response_model=dict)
async def list_invoices(
    page: int = Query(1, ge=1),
    size: int = Query(5, ge=1, le=100),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    product_name: Optional[str] = Query(None),
    sales_man: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    q = db.query(Invoice)
    # Optional filters
    try:
        start_dt = datetime.fromisoformat(start_date) if start_date else None
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid start_date format. Use ISO 8601.")
    try:
        end_dt = datetime.fromisoformat(end_date) if end_date else None
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid end_date format. Use ISO 8601.")
    if start_dt is not None:
        q = q.filter(Invoice.created_at >= start_dt)
    if end_dt is not None:
        q = q.filter(Invoice.created_at <= end_dt)
    if sales_man:
        q = q.filter(Invoice.sales_man.contains(sales_man))
    if product_name:
        # Filter invoices that have at least one item whose product name contains the term
        q = q.join(InvoiceItem).filter(InvoiceItem.product_name.contains(product_name)).distinct()
    total = q.count()
    offset = (page - 1) * size
    rows = q.order_by(Invoice.created_at.desc()).offset(offset).limit(size).all()
    items = [
        {
            "id": r.id,
            "sales_man": r.sales_man,
            "note": r.note,
            "total": r.total,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "items_count": len(r.items),
        }
        for r in rows
    ]
    pages = (total + size - 1) // size
    return {"items": items, "total": total, "page": page, "size": size, "pages": pages}

@router.get("/{invoice_id}", response_model=dict)
async def get_invoice(invoice_id: int, db: Session = Depends(get_db)):
    inv = db.query(Invoice).get(invoice_id)
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return {
        "id": inv.id,
        "sales_man": inv.sales_man,
        "note": inv.note,
        "total": inv.total,
        "created_at": inv.created_at.isoformat() if inv.created_at else None,
        "items": [
            {
                "id": it.id,
                "product_name": it.product_name,
                "quantity": it.quantity,
                "price": it.price,
                "total": it.quantity * it.price,
            }
            for it in inv.items
        ],
    }


