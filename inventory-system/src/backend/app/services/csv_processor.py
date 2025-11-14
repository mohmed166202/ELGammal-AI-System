import pandas as pd
import io
from typing import Dict, List, Tuple, Optional
from ..utils.helpers import parse_date, parse_decimal, parse_int, validate_csv_data
from ..utils.constants import CSV_COLUMN_MAPPINGS
from ..utils.logging_config import logger, log_file_operation, log_business_logic, log_error

class CSVProcessor:
    def __init__(self):
        self.column_mappings = CSV_COLUMN_MAPPINGS
    
    def process_file(self, file_content: bytes, filename: str) -> Dict:
        """Process uploaded CSV/Excel file and return structured data"""
        log_file_operation("process_file", filename, file_size=len(file_content))
        
        try:
            # Read file based on extension
            if filename.endswith('.csv'):
                df = pd.read_csv(io.StringIO(file_content.decode('utf-8')))
                log_business_logic("file_read", file_type="csv", rows=len(df), columns=len(df.columns))
            elif filename.endswith(('.xlsx', '.xls')):
                df = pd.read_excel(io.BytesIO(file_content))
                log_business_logic("file_read", file_type="excel", rows=len(df), columns=len(df.columns))
            else:
                logger.error("Unsupported file format", filename=filename)
                return {"error": "Unsupported file format"}
            
            # Validate data
            validation_result = validate_csv_data(df)
            if validation_result["errors"]:
                logger.error("File validation failed", filename=filename, errors=validation_result["errors"])
                return {"error": "Validation failed", "details": validation_result}
            
            # Log warnings but continue processing
            if validation_result["warnings"]:
                logger.warning("File validation warnings", filename=filename, warnings=validation_result["warnings"])
            
            # Map columns to standard names
            mapped_data = self._map_columns(df)
            log_business_logic("column_mapping", filename=filename, mapped_columns=list(mapped_data.columns))
            
            # Parse and clean data
            processed_data = self._process_data(mapped_data)
            
            logger.info(
                "File processed successfully",
                filename=filename,
                total_rows=len(processed_data),
                preview_rows=min(5, len(processed_data))
            )
            
            return {
                "success": True,
                "data": processed_data,
                "total_rows": len(processed_data),
                "preview": processed_data[:5]  # First 5 rows for preview
            }
            
        except Exception as e:
            log_error(e, "process_file", filename=filename, file_size=len(file_content))
            return {"error": f"Failed to process file: {str(e)}"}
    
    def _map_columns(self, df: pd.DataFrame) -> pd.DataFrame:
        """Map CSV columns to standard database column names"""
        column_mapping = {}
        
        for standard_name, possible_names in self.column_mappings.items():
            for col in df.columns:
                if col in possible_names:
                    column_mapping[col] = standard_name
                    break
        
        # Rename columns
        df_mapped = df.rename(columns=column_mapping)
        
        # Add missing columns with default values
        for standard_name in self.column_mappings.keys():
            if standard_name not in df_mapped.columns:
                df_mapped[standard_name] = None
        
        return df_mapped
    
    def _process_data(self, df: pd.DataFrame) -> List[Dict]:
        """Process and clean the mapped data"""
        processed_data = []
        seen_names = set()
        log_business_logic("process_rows_start", total_rows=len(df))
        
        for index, row in df.iterrows():
            try:
                # Parse basic product data
                name = str(row.get("name", "")).strip() if pd.notna(row.get("name")) else ""
                if not name:
                    log_business_logic("row_skipped", row_number=index + 1, reason="missing_name")
                    continue
                    
                # Skip duplicates
                if name in seen_names:
                    log_business_logic("row_skipped", row_number=index + 1, reason="duplicate_name", name=name)
                    continue
                seen_names.add(name)
                
                product_data = {
                    "name": name,
                    "description": str(row.get("description", "")).strip() if pd.notna(row.get("description")) else None,
                    "place": str(row.get("place", "")).strip() if pd.notna(row.get("place")) else None,
                    "category": str(row.get("category", "")).strip() if pd.notna(row.get("category")) else None,
                    "status": str(row.get("status", "Active")).strip() if pd.notna(row.get("status")) else "Active",
                    "row_number": index + 1
                }
                
                # Parse inventory data
                inventory_data = []
                if pd.notna(row.get("shop_4_qty")):
                    qty = parse_int(row.get("shop_4_qty"))
                    if qty is not None:
                        inventory_data.append({
                            "location": "Shop 4",
                            "quantity": qty
                        })
                
                if pd.notna(row.get("store_1_qty")):
                    qty = parse_int(row.get("store_1_qty"))
                    if qty is not None:
                        inventory_data.append({
                            "location": "Store 1",
                            "quantity": qty
                        })
                
                if inventory_data:
                    log_business_logic("inventory_parsed", row_number=index + 1, items=len(inventory_data))
                else:
                    log_business_logic("inventory_empty", row_number=index + 1)
                
                # Parse pricing data
                pricing_data = None
                if pd.notna(row.get("qty_price")) or pd.notna(row.get("user_price")):
                    pricing_data = {
                        "date": pd.Timestamp.now().date(),
                        "qty_price": parse_decimal(row.get("qty_price")),
                        "user_price": parse_decimal(row.get("user_price"))
                    }
                    log_business_logic(
                        "pricing_parsed",
                        row_number=index + 1,
                        has_qty_price=pricing_data["qty_price"] is not None,
                        has_user_price=pricing_data["user_price"] is not None
                    )
                else:
                    log_business_logic("pricing_empty", row_number=index + 1)
                
                # Combine all data
                row_data = {
                    "product": product_data,
                    "inventory": inventory_data,
                    "pricing": pricing_data
                }
                
                processed_data.append(row_data)
                log_business_logic("row_processed", row_number=index + 1, name=name)
                
            except Exception as e:
                logger.error(f"Error processing row {index + 1}: {str(e)}")
                processed_data.append({
                    "error": f"Row {index + 1}: {str(e)}",
                    "row_number": index + 1
                })
        
        log_business_logic("process_rows_end", processed_rows=len(processed_data))
        return processed_data
    
    def validate_import_data(self, data: List[Dict]) -> Dict:
        """Validate processed data before import"""
        errors = []
        warnings = []
        
        for item in data:
            if "error" in item:
                errors.append(item["error"])
                continue
            
            product = item.get("product", {})
            
            # Check required fields
            if not product.get("name"):
                errors.append(f"Row {item.get('row_number', '?')}: Product name is required")
        
        return {
            "valid": len(errors) == 0,
            "errors": errors,
            "warnings": warnings
        }
