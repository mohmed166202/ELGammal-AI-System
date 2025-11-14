from datetime import datetime, date
from decimal import Decimal
from typing import Any, Dict, List, Optional
import pandas as pd

def format_currency(value: Optional[Decimal]) -> str:
    """Format decimal value as currency string"""
    if value is None:
        return "0.00"
    return f"{value:.2f}"

def parse_date(date_str: str) -> Optional[date]:
    """Parse date string to date object"""
    if not date_str:
        return None
    
    try:
        # Try different date formats
        for fmt in ["%Y-%m-%d", "%m/%d/%Y", "%d/%m/%Y", "%Y-%m-%d %H:%M:%S"]:
            try:
                return datetime.strptime(date_str, fmt).date()
            except ValueError:
                continue
        return None
    except:
        return None

def parse_decimal(value: Any) -> Optional[Decimal]:
    """Parse value to Decimal"""
    if value is None or value == "":
        return None
    
    try:
        # Remove currency symbols and commas
        if isinstance(value, str):
            value = value.replace("$", "").replace(",", "").strip()
        return Decimal(str(value))
    except:
        return None

def parse_int(value: Any) -> Optional[int]:
    """Parse value to integer"""
    if value is None or value == "":
        return None
    
    try:
        if isinstance(value, str):
            value = value.replace(",", "").strip()
        return int(float(value))
    except:
        return None

def validate_csv_data(df: pd.DataFrame) -> Dict[str, List[str]]:
    """Validate CSV data and return errors"""
    errors = []
    warnings = []
    
    # Check required columns
    required_columns = ["Name"]
    missing_columns = [col for col in required_columns if col not in df.columns]
    if missing_columns:
        errors.append(f"Missing required columns: {', '.join(missing_columns)}")
    
    # Check for empty names
    if "Name" in df.columns:
        empty_names = df[df["Name"].isna() | (df["Name"].astype(str).str.strip() == "")]
        if not empty_names.empty:
            errors.append(f"Empty product names found in rows: {empty_names.index.tolist()}")
    
    # Check for duplicate names - treat as warnings instead of errors
    if "Name" in df.columns:
        duplicates = df[df["Name"].duplicated(keep=False)]  # Find all duplicates
        if not duplicates.empty:
            duplicate_names = duplicates["Name"].unique()
            warnings.append(f"Duplicate product names found: {list(duplicate_names)}")
    
    return {"errors": errors, "warnings": warnings}
