# Constants for the inventory management system

# Transaction types
TRANSACTION_TYPES = {
    "PURCHASE": "purchase",
    "SALE": "sale", 
    "ADJUSTMENT": "adjustment"
}

# Product statuses
PRODUCT_STATUSES = {
    "ACTIVE": "Active",
    "INACTIVE": "Inactive",
    "DISCONTINUED": "Discontinued"
}

# File upload constants
ALLOWED_FILE_EXTENSIONS = [".csv", ".xlsx", ".xls"]
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB

# CSV column mappings
CSV_COLUMN_MAPPINGS = {
    "name": ["Name", "Product Name", "Product"],
    "description": ["Description", "Desc"],
    "place": ["Place", "Location", "Warehouse"],
    "category": ["Category", "Type"],
    "status": ["Status", "State"],
    "shop_4_qty": ["Shop_4_Qty", "Shop 4 Qty", "Shop4Qty"],
    "store_1_qty": ["Store_1_Qty", "Store 1 Qty", "Store1Qty"],
    "total_qty": ["Total_Qty", "Total Qty", "TotalQty"],
    "qty_price": ["Current_QTY_Price", "QTY Price", "QtyPrice"],
    "user_price": ["Current_User_Price", "User Price", "UserPrice"]
}

# Pagination
DEFAULT_PAGE_SIZE = 20
MAX_PAGE_SIZE = 100
