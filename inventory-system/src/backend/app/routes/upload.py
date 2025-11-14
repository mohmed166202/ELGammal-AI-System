import uuid
import json
import logging
import tempfile
import os
from pathlib import Path
from typing import List, Optional, Dict, Any
from datetime import date as dt_date
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Request
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel

from ..database.connection import get_db
from ..models.product import Product
from ..services.csv_processor import CSVProcessor
from ..schemas import ProductCreate

router = APIRouter()

# Request/Response models
class FileUploadResponse(BaseModel):
    filename: str
    size: int
    message: str
    preview_data: List[Dict[str, Any]]
    errors: Optional[List[str]] = None


class BulkImportRequest(BaseModel):
    filename: str
    column_mapping: Optional[Dict[str, str]] = {}


# File upload endpoint
@router.post("/", response_model=FileUploadResponse)
async def upload_file(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """Upload and process CSV/Excel file"""

    # Validate file type
    file_extension = os.path.splitext(file.filename)[1].lower()
    allowed_extensions = {'.csv', '.xlsx', '.xls'}

    if file_extension not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"File type not allowed. Allowed types: {', '.join(allowed_extensions)}"
        )

    # Validate file size (10MB limit)
    file_content = await file.read()
    max_size = 10 * 1024 * 1024  # 10MB

    if len(file_content) > max_size:
        raise HTTPException(
            status_code=400,
            detail=f"File too large. Maximum size: {max_size / (1024*1024):.1f}MB"
        )

    # Process file
    csv_processor = CSVProcessor()
    result = csv_processor.process_file(file_content, file.filename)

    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])

    # Validate processed data
    validation_result = csv_processor.validate_import_data(result["data"])

    return FileUploadResponse(
        filename=file.filename,
        size=len(file_content),
        message="File processed successfully",
        preview_data=result["preview"],
        errors=validation_result["errors"] if not validation_result["valid"] else None
    )


# Import data endpoint
@router.post("/import/start")
async def import_data(
    request: BulkImportRequest,
    db: Session = Depends(get_db)
):
    """Import processed data into database"""

    return {
        "message": "Data import initiated",
        "filename": request.filename,
        "status": "processing"
    }


# Advanced processing endpoint
@router.post("/process", status_code=200)
async def process_upload(
    request: Request,
    db: Session = Depends(get_db)
):
    logger = logging.getLogger("api")

    try:
        file_id = None
        column_mapping = {}
        file_content = None
        filename = None

        content_type = request.headers.get('content-type', '')
        logger.info(f"Advanced processing - Content-Type: {content_type}")

        # Handle multipart/form-data
        if content_type.startswith('multipart/form-data'):
            form = await request.form()
            file_id = form.get('file_id')
            mapping_str = form.get('column_mapping', '{}')

            try:
                column_mapping = json.loads(mapping_str) if mapping_str else {}
            except json.JSONDecodeError:
                column_mapping = {}

            uploaded_file = form.get('file')
            if uploaded_file and hasattr(uploaded_file, 'filename') and uploaded_file.filename:
                filename = uploaded_file.filename
                file_content = await uploaded_file.read()

        # Handle application/x-www-form-urlencoded
        elif content_type.startswith('application/x-www-form-urlencoded'):
            form = await request.form()
            file_id = form.get('file_id')
            mapping_str = form.get('column_mapping', '{}')
            try:
                column_mapping = json.loads(mapping_str) if mapping_str else {}
            except json.JSONDecodeError:
                column_mapping = {}

        # Handle application/json
        elif content_type.startswith('application/json'):
            body = await request.json()
            file_id = body.get('file_id')
            column_mapping = body.get('column_mapping', {})
            if 'file_content' in body:
                import base64
                file_content = base64.b64decode(body['file_content'])
                filename = body.get('filename', 'uploaded_file')

        # Ensure column_mapping is a dict
        if not isinstance(column_mapping, dict):
            column_mapping = {}

        # Ensure all keys and values are strings
        clean_mapping = {str(k): str(v) if v is not None else "" for k, v in column_mapping.items()}

        processed_data = []
        errors = []

        if file_content:
            try:
                csv_processor = CSVProcessor()
                result = csv_processor.process_file(file_content, filename or 'uploaded_file')

                if "error" in result:
                    errors.append(result["error"])
                else:
                    data = result["data"]

                    if clean_mapping:
                        mapped_data = []
                        for row in data:
                            mapped_row = {}
                            for csv_col, db_col in clean_mapping.items():
                                if csv_col in row and db_col:
                                    mapped_row[db_col] = row[csv_col]
                            for key, value in row.items():
                                if key not in clean_mapping:
                                    mapped_row[key] = value
                            mapped_data.append(mapped_row)
                        data = mapped_data

                    validation = csv_processor.validate_import_data(data)
                    if validation["valid"]:
                        processed_data = data
                        return {
                            "success": True,
                            "message": "File processed successfully. Ready for import.",
                            "file_id": file_id or str(uuid.uuid4()),
                            "processed_rows": len(processed_data),
                            "status": "ready_for_import",
                            "preview_data": processed_data[:5],
                            "total_rows": len(processed_data),
                            "errors": errors if errors else None,
                            "applied_mapping": clean_mapping
                        }
                    else:
                        processed_data = data
                        errors.extend(validation["errors"])
            except Exception as e:
                errors.append(str(e))

        if errors and not processed_data:
            return {
                "success": False,
                "message": "File processing failed",
                "file_id": file_id or str(uuid.uuid4()),
                "processed_rows": 0,
                "status": "error",
                "errors": errors,
                "applied_mapping": clean_mapping
            }
        else:
            return {
                "success": True,
                "message": "File processed successfully",
                "file_id": file_id or str(uuid.uuid4()),
                "processed_rows": len(processed_data),
                "total_rows": len(processed_data) if processed_data else 0,
                "status": "ready_for_import",
                "preview_data": processed_data,
                "errors": errors if errors else None,
                "applied_mapping": clean_mapping
            }

    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "message": "Processing failed but handled gracefully",
            "file_id": str(uuid.uuid4()),
            "column_mapping": {},
            "status": "error"
        }


# Template endpoints
@router.get("/templates/csv")
async def download_csv_template():
    return {
        "filename": "inventory_template.csv",
        "headers": [
            "Name", "Description", "Place", "Category", "Status",
            "Shop_4_Qty", "Store_1_Qty", "Total_Qty",
            "Current_QTY_Price", "Current_User_Price"
        ],
        "sample_data": [
            [
                "Sample Product 1", "Sample description", "Warehouse A", "Electronics", "Active",
                10, 5, 15, 25.50, 30.00
            ],
            [
                "Sample Product 2", "Another description", "Warehouse B", "Components", "Active",
                20, 10, 30, 15.75, 18.50
            ]
        ]
    }


@router.get("/templates/excel")
async def download_excel_template():
    return {
        "message": "Excel template download endpoint",
        "note": "In a real implementation, this would generate and return an Excel file"
    }


@router.post("/import")
async def import_products(
    data: List[dict],
    db: Session = Depends(get_db)
):
    logger = logging.getLogger("api")
    imported_count = 0
    skipped_count = 0
    errors = []

    try:
        for i, item in enumerate(data):
            try:
                product_data = item.get("product", item)
                name = str(product_data.get("Name") or product_data.get("name") or "").strip()

                if not name or name == "None":
                    continue

                existing = db.query(Product).filter(
                    func.lower(Product.Name) == func.lower(name)
                ).first()

                if existing:
                    skipped_count += 1
                    continue

                def to_int(val):
                    try:
                        if val is None or (isinstance(val, str) and val.strip() == ""):
                            return 0
                        if isinstance(val, int):
                            return val
                        if isinstance(val, float):
                            return int(round(val))
                        return int(float(str(val).strip()))
                    except Exception:
                        return 0

                new_product = Product(
                    Name=name,
                    Description=product_data.get("Description") or product_data.get("description"),
                    Place=product_data.get("Place") or product_data.get("place"),
                    Category=product_data.get("Category") or product_data.get("category"),
                    Status=(product_data.get("Status") or product_data.get("status") or "Active"),
                    Shop_4_Qty=to_int(product_data.get("Shop_4_Qty") or product_data.get("shop_4_qty")),
                    Store_1_Qty=to_int(product_data.get("Store_1_Qty") or product_data.get("store_1_qty")),
                    Total_Qty=to_int(product_data.get("Total_Qty")),
                    Current_QTY_Price=to_int(product_data.get("Current_QTY_Price") or product_data.get("current_qty_price")),
                    Current_User_Price=to_int(product_data.get("Current_User_Price") or product_data.get("current_user_price")),
                    Image_URL=product_data.get("Image_URL") or product_data.get("image_url"),
                    DataSheet_URL=product_data.get("DataSheet_URL") or product_data.get("datasheet_url"),
                )

                if not new_product.Total_Qty:
                    new_product.Total_Qty = (new_product.Shop_4_Qty or 0) + (new_product.Store_1_Qty or 0)

                db.add(new_product)
                db.flush()

                imported_count += 1

            except Exception as item_error:
                errors.append(f"Item {i+1}: {str(item_error)}")
                continue

        db.commit()

        return {
            "success": True,
            "imported_count": imported_count,
            "skipped_count": skipped_count,
            "errors": errors,
            "total_items": len(data)
        }

    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Import failed: {str(e)}")
