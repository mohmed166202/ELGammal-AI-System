from pydantic import BaseModel, Field, validator
from typing import Optional, List
from datetime import datetime

# Product schemas matching the MySQL inventory_sample table
class ProductBase(BaseModel):
    Name: str = Field(..., min_length=1, max_length=255)
    Description: Optional[str] = None
    Place: Optional[str] = Field(None, max_length=100)
    Image_URL: Optional[str] = Field(None, max_length=500)
    DataSheet_URL: Optional[str] = Field(None, max_length=500)
    Shop_4_Qty: int = Field(0, ge=0)
    Store_1_Qty: int = Field(0, ge=0)
    Total_Qty: int = Field(0, ge=0)
    Current_QTY_Price: int = Field(0, ge=0)
    Current_User_Price: int = Field(0, ge=0)
    Category: Optional[str] = Field(None, max_length=100)
    Status: str = Field("Active", max_length=20)

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    Name: Optional[str] = Field(None, min_length=1, max_length=255)
    Description: Optional[str] = None
    Place: Optional[str] = Field(None, max_length=100)
    Image_URL: Optional[str] = Field(None, max_length=500)
    DataSheet_URL: Optional[str] = Field(None, max_length=500)
    Shop_4_Qty: Optional[int] = Field(None, ge=0)
    Store_1_Qty: Optional[int] = Field(None, ge=0)
    Total_Qty: Optional[int] = Field(None, ge=0)
    Current_QTY_Price: Optional[int] = Field(None, ge=0)
    Current_User_Price: Optional[int] = Field(None, ge=0)
    Category: Optional[str] = Field(None, max_length=100)
    Status: Optional[str] = Field(None, max_length=20)

class PurchaseHistoryItem(BaseModel):
    id: int
    product_name: str
    quantity: int
    price: int
    note: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class PurchaseHistoryCreate(BaseModel):
    quantity: int = Field(..., ge=1)
    price: int = Field(..., ge=0)
    note: Optional[str] = None

class Product(ProductBase):
    
    class Config:
        from_attributes = True

# User schemas (keeping for authentication)
class UserBase(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: str = Field(..., pattern=r"^[^@]+@[^@]+\.[^@]+$")

class UserCreate(UserBase):
    password: str = Field(..., min_length=6)

class UserUpdate(BaseModel):
    username: Optional[str] = Field(None, min_length=3, max_length=50)
    email: Optional[str] = Field(None, pattern=r"^[^@]+@[^@]+\.[^@]+$")
    password: Optional[str] = Field(None, min_length=6)
    is_active: Optional[bool] = None
    is_admin: Optional[bool] = None

class User(UserBase):
    id: int
    is_active: bool
    is_admin: bool
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

# File upload schemas
class FileUploadResponse(BaseModel):
    filename: str
    size: int
    message: str
    preview_data: Optional[List[dict]] = None
    errors: Optional[List[str]] = None

class BulkImportRequest(BaseModel):
    filename: str
    column_mapping: dict
    skip_errors: bool = False

# Pagination schemas
class PaginationParams(BaseModel):
    page: int = Field(1, ge=1)
    size: int = Field(20, ge=1, le=100)
    search: Optional[str] = None
    category: Optional[str] = None
    status: Optional[str] = None

class PaginatedResponse(BaseModel):
    items: List[dict]
    total: int
    page: int
    size: int
    pages: int