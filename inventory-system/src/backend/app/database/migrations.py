from .connection import engine, Base
from sqlalchemy import text
from ..models import product, user, purchase_history  # noqa: F401
from ..models import invoice  # noqa: F401
from ..models import rag  # noqa: F401

def create_tables():
    """Create all database tables"""
    Base.metadata.create_all(bind=engine)


def ensure_schema():
    """Ensure new columns/tables exist without requiring a manual migration.

    - Adds Image_URL to inventory_sample if missing
    - Creates purchase_history table if missing
    - Creates invoices and invoice_items tables if missing
    - Adds role column to users if missing
    """
    with engine.connect() as conn:
        # Detect current database for information_schema
        current_db = conn.exec_driver_sql("SELECT DATABASE()").scalar()

        # 1) Ensure Image_URL and DataSheet_URL columns on inventory_sample
        column_exists_sql = text(
            """
            SELECT COUNT(*) FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = :db AND TABLE_NAME = 'inventory_sample' AND COLUMN_NAME = 'Image_URL'
            """
        )
        has_image_col = conn.execute(column_exists_sql, {"db": current_db}).scalar() or 0
        if int(has_image_col) == 0:
            # MySQL add column
            conn.exec_driver_sql("ALTER TABLE inventory_sample ADD COLUMN Image_URL VARCHAR(500) NULL")

        column_exists_sql_ds = text(
            """
            SELECT COUNT(*) FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = :db AND TABLE_NAME = 'inventory_sample' AND COLUMN_NAME = 'DataSheet_URL'
            """
        )
        has_ds_col = conn.execute(column_exists_sql_ds, {"db": current_db}).scalar() or 0
        if int(has_ds_col) == 0:
            conn.exec_driver_sql("ALTER TABLE inventory_sample ADD COLUMN DataSheet_URL VARCHAR(500) NULL")

        # 1b) Ensure inventory_sample.Name is VARCHAR(191) (avoid long TEXT and utf8mb4 key length issues)
        name_col_info_sql = text(
            """
            SELECT DATA_TYPE, CHARACTER_MAXIMUM_LENGTH
            FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = :db AND TABLE_NAME = 'inventory_sample' AND COLUMN_NAME = 'Name'
            """
        )
        row = conn.execute(name_col_info_sql, {"db": current_db}).first()
        if row is not None:
            data_type, char_len = row[0], row[1]
            if data_type.lower() != 'varchar' or (char_len is not None and int(char_len) > 191):
                conn.exec_driver_sql("ALTER TABLE inventory_sample MODIFY COLUMN Name VARCHAR(191) NOT NULL")

        # Ensure index on inventory_sample.Name (required for FK references)
        name_index_exists_sql = text(
            """
            SELECT COUNT(*) FROM information_schema.STATISTICS
            WHERE TABLE_SCHEMA = :db AND TABLE_NAME = 'inventory_sample' AND INDEX_NAME = 'ix_inventory_sample_Name'
            """
        )
        has_name_index = conn.execute(name_index_exists_sql, {"db": current_db}).scalar() or 0
        if int(has_name_index) == 0:
            conn.exec_driver_sql("CREATE INDEX ix_inventory_sample_Name ON inventory_sample (Name)")

        # 2) Ensure purchase_history table exists (use IF NOT EXISTS to avoid FK error race)
        table_exists_sql = text(
            """
            SELECT COUNT(*) FROM information_schema.TABLES
            WHERE TABLE_SCHEMA = :db AND TABLE_NAME = 'purchase_history'
            """
        )
        has_history = conn.execute(table_exists_sql, {"db": current_db}).scalar() or 0
        if int(has_history) == 0:
            conn.exec_driver_sql(
                """
                CREATE TABLE IF NOT EXISTS purchase_history (
                    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
                    product_name VARCHAR(255) NOT NULL,
                    quantity INT NOT NULL,
                    price INT NOT NULL,
                    note TEXT NULL,
                    created_at DATETIME(6) DEFAULT CURRENT_TIMESTAMP(6) NOT NULL,
                    INDEX ix_purchase_history_product_name (product_name),
                    CONSTRAINT fk_purchase_history_product
                      FOREIGN KEY (product_name) REFERENCES inventory_sample (Name)
                      ON DELETE CASCADE ON UPDATE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """
            )

        # 3) Ensure invoices table exists
        invoices_exists_sql = text(
            """
            SELECT COUNT(*) FROM information_schema.TABLES
            WHERE TABLE_SCHEMA = :db AND TABLE_NAME = 'invoices'
            """
        )
        has_invoices = conn.execute(invoices_exists_sql, {"db": current_db}).scalar() or 0
        if int(has_invoices) == 0:
            conn.exec_driver_sql(
                """
                CREATE TABLE IF NOT EXISTS invoices (
                    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
                    sales_man VARCHAR(255) NULL,
                    note VARCHAR(1024) NULL,
                    total INT NOT NULL DEFAULT 0,
                    created_at DATETIME(6) DEFAULT CURRENT_TIMESTAMP(6) NOT NULL
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """
            )

        # 4) Ensure invoice_items table exists
        invoice_items_exists_sql = text(
            """
            SELECT COUNT(*) FROM information_schema.TABLES
            WHERE TABLE_SCHEMA = :db AND TABLE_NAME = 'invoice_items'
            """
        )
        has_invoice_items = conn.execute(invoice_items_exists_sql, {"db": current_db}).scalar() or 0
        if int(has_invoice_items) == 0:
            conn.exec_driver_sql(
                """
                CREATE TABLE IF NOT EXISTS invoice_items (
                    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
                    invoice_id INT NOT NULL,
                    product_name VARCHAR(255) NOT NULL,
                    quantity INT NOT NULL,
                    price INT NOT NULL,
                    INDEX ix_invoice_items_invoice_id (invoice_id),
                    INDEX ix_invoice_items_product_name (product_name),
                    CONSTRAINT fk_invoice_items_invoice
                      FOREIGN KEY (invoice_id) REFERENCES invoices (id)
                      ON DELETE CASCADE ON UPDATE CASCADE,
                    CONSTRAINT fk_invoice_items_product
                      FOREIGN KEY (product_name) REFERENCES inventory_sample (Name)
                      ON DELETE RESTRICT ON UPDATE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """
            )

        # 5) Ensure users.role column exists
        users_role_exists_sql = text(
            """
            SELECT COUNT(*) FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = :db AND TABLE_NAME = 'users' AND COLUMN_NAME = 'role'
            """
        )
        has_users_role = conn.execute(users_role_exists_sql, {"db": current_db}).scalar() or 0
        if int(has_users_role) == 0:
            conn.exec_driver_sql("ALTER TABLE users ADD COLUMN role VARCHAR(20) NULL")
