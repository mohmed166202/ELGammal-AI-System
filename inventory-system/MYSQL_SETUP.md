# MySQL Database Configuration Instructions

This document provides step-by-step instructions for configuring the inventory management system to work with your existing MySQL database.

## Prerequisites

1. **MySQL Server** installed and running on your system
2. **Python 3.8+** with pip installed
3. **MySQL credentials** (provided below)

## Database Information

- **Host**: localhost
- **Port**: 3306
- **Database Name**: inventory_sample
- **Username**: root
- **Password**: Mm@01151800275$

## Table Schema

The system uses a single table `inventory_sample` with the following structure:

| Column Name | Type | Description |
|-------------|------|-------------|
| id | INT (Primary Key, Auto Increment) | Unique identifier |
| Name | VARCHAR(255) | Product name |
| Description | TEXT | Product description |
| Place | VARCHAR(100) | Storage location |
| Shop_4_Qty | INT | Quantity in Shop 4 |
| Store_1_Qty | INT | Quantity in Store 1 |
| Total_Qty | INT | Total quantity |
| Current_QTY_Price | INT | Current quantity price |
| Current_User_Price | INT | Current user price |
| Category | VARCHAR(100) | Product category |
| Status | VARCHAR(20) | Product status (default: Active) |
| created_at | DATETIME | Creation timestamp |
| updated_at | DATETIME | Last update timestamp |

## Setup Steps

### 1. Install Python Dependencies

```bash
cd inventory-system/src/backend
pip install -r requirements.txt
```

### 2. Check Your Existing Database

Run the database check script to verify your existing database:

```bash
python check_database.py
```

This script will:
- Verify the `inventory_sample` database exists
- Check if the `inventory_sample` table exists and show its structure
- Verify the connection to your existing database
- Show how many records are currently in the table

### 3. Test the Connection

Run the connection test script:

```bash
python test_mysql_connection.py
```

This will verify that:
- MySQL connection is working
- Database exists and is accessible
- Tables are accessible correctly
- Table structure matches the expected schema

### 4. Start the Application

```bash
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## Troubleshooting

### Connection Issues

If you encounter connection issues:

1. **Verify MySQL is running**:
   ```bash
   # On Windows
   net start mysql
   
   # On Linux/Mac
   sudo systemctl start mysql
   ```

2. **Check MySQL credentials**:
   - Username: `root`
   - Password: `Mm@01151800275$`
   - Host: `localhost`
   - Port: `3306`

3. **Verify database exists**:
   ```sql
   SHOW DATABASES;
   ```

4. **Check table structure**:
   ```sql
   USE inventory_sample;
   DESCRIBE inventory_sample;
   ```

### Common Issues

1. **"Access denied" error**: Check username and password
2. **"Can't connect to MySQL server"**: Ensure MySQL service is running
3. **"Unknown database"**: Run `create_database.py` first
4. **"Table doesn't exist"**: Run `create_database.py` to create tables

## API Endpoints

Once the database is set up, the following API endpoints will be available:

- `GET /api/products/` - List all products (paginated)
- `GET /api/products/{id}` - Get specific product
- `POST /api/products/` - Create new product
- `PUT /api/products/{id}` - Update product
- `DELETE /api/products/{id}` - Delete product
- `GET /api/products/categories/list` - Get all categories
- `GET /api/products/stats/summary` - Get product statistics

## Data Migration

If you have existing data in CSV format, you can use the file upload functionality to import it:

1. Go to the admin panel in the frontend
2. Use the file upload feature
3. Map CSV columns to database fields
4. Import the data

## Security Notes

- Change the default password in production
- Use environment variables for sensitive data
- Enable SSL for production deployments
- Regularly backup your database

## Support

If you encounter any issues during setup, check:

1. MySQL error logs
2. Application logs
3. Network connectivity
4. Firewall settings

For additional help, refer to the main project documentation or contact the development team.
