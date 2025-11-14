from fastapi import FastAPI, Depends, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import sys
import os
import time
from datetime import datetime

# Add the parent directory to the path to import config
sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from config import settings

# Import database connection
from .database.connection import engine
from .database.migrations import create_tables, ensure_schema

# Import routes
from .routes import products, upload, admin, invoices
from .routes import ai

# Import logging
from .utils.logging_config import logger, RequestLogger, log_api_call, log_error

# Create FastAPI app
app = FastAPI(
    title="Inventory Management System",
    description="A comprehensive inventory management system with file upload capabilities",
    version="1.0.0"
)

# Request logging is handled by the HTTP middleware below

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files for uploads
app.mount("/uploads", StaticFiles(directory=settings.upload_folder), name="uploads")

# Include routers
app.include_router(products.router, prefix="/api/products", tags=["products"])
app.include_router(upload.router, prefix="/api/upload", tags=["upload"])
app.include_router(admin.router, prefix="/api/admin", tags=["admin"])
app.include_router(invoices.router, prefix="/api/invoices", tags=["invoices"])
app.include_router(ai.router, prefix="/api/ai", tags=["ai"])

@app.on_event("startup")
async def startup_event():
    """Verify database connection on startup"""
    logger.info("Starting Inventory Management System", version="1.0.0")
    try:
        # Test database connection
        from sqlalchemy import text
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        # Ensure schema first (indexes/columns/tables needed for FKs), then create ORM tables
        ensure_schema()
        create_tables()
        logger.info("Database connection verified successfully")

        # Auto-initialize RAG store from MySQL products if empty
        try:
            from .services.vector_store import get_vector_store
            store = get_vector_store()
            emb, _, _ = store.load()
            if emb.size == 0:
                from .services.rag_service import reindex_all_products
                count = reindex_all_products()
                logger.info(f"RAG initialized: indexed {count} products")
        except Exception as init_e:
            logger.error(f"RAG init failed: {init_e}")

        # Seed default admin user if not exists
        try:
            from .database.connection import SessionLocal
            from .models.user import User
            from passlib.context import CryptContext
            db = SessionLocal()
            pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

            existing = db.query(User).filter(User.username == "mohmed").first()
            if not existing:
                hashed = pwd_context.hash("Mm@01151800275$")
                user = User(
                    username="mohmed",
                    email="mohmedessam166202@gmail.com",
                    hashed_password=hashed,
                    is_active=True,
                    is_admin=True,
                )
                db.add(user)
                db.commit()
                logger.info("Seeded default admin user 'mohmed'")
            db.close()
        except Exception as se:
            logger.error(f"Failed to seed default admin user: {se}")
    except Exception as e:
        logger.error(f"Database connection failed: {e}")
        raise

@app.middleware("http")
async def log_requests(request: Request, call_next):
    """Log all HTTP requests and responses"""
    start_time = time.time()
    
    # Log request
    log_api_call(
        endpoint=str(request.url.path),
        method=request.method,
        client_ip=request.client.host if request.client else "unknown",
        user_agent=request.headers.get("user-agent", "unknown")
    )
    
    # Process request
    response = await call_next(request)
    
    # Log response
    process_time = time.time() - start_time
    log_api_call(
        endpoint=str(request.url.path),
        method=request.method,
        status_code=response.status_code,
        process_time=f"{process_time:.4f}s"
    )
    
    return response

@app.get("/")
async def root():
    """Root endpoint"""
    logger.info("Root endpoint accessed")
    return {"message": "Inventory Management System API", "version": "1.0.0"}

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    logger.info("Health check endpoint accessed")
    return {"status": "healthy", "environment": settings.environment}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
