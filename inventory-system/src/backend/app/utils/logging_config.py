import structlog
import logging
import sys
from datetime import datetime
from typing import Any, Dict
import json

def setup_logging():
    """Configure structured logging for the application"""
    
    # Configure structlog
    structlog.configure(
        processors=[
            structlog.stdlib.filter_by_level,
            structlog.stdlib.add_logger_name,
            structlog.stdlib.add_log_level,
            structlog.stdlib.PositionalArgumentsFormatter(),
            structlog.processors.TimeStamper(fmt="iso"),
            structlog.processors.StackInfoRenderer(),
            structlog.processors.format_exc_info,
            structlog.processors.UnicodeDecoder(),
            structlog.processors.JSONRenderer()
        ],
        context_class=dict,
        logger_factory=structlog.stdlib.LoggerFactory(),
        wrapper_class=structlog.stdlib.BoundLogger,
        cache_logger_on_first_use=True,
    )
    
    # Configure standard logging
    logging.basicConfig(
        format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
        stream=sys.stdout,
        level=logging.INFO,
    )
    
    # Set specific loggers
    logging.getLogger("uvicorn").setLevel(logging.INFO)
    logging.getLogger("uvicorn.access").setLevel(logging.INFO)
    logging.getLogger("sqlalchemy.engine").setLevel(logging.INFO)
    logging.getLogger("sqlalchemy.pool").setLevel(logging.INFO)
    
    return structlog.get_logger()

# Create the main logger
logger = setup_logging()

class RequestLogger:
    """Middleware for logging HTTP requests and responses"""
    
    def __init__(self, app):
        self.app = app
        self.logger = structlog.get_logger("request")
    
    async def __call__(self, scope, receive, send):
        if scope["type"] == "http":
            # Log request
            request_id = datetime.now().strftime("%Y%m%d_%H%M%S_%f")
            self.logger.info(
                "Request started",
                request_id=request_id,
                method=scope["method"],
                path=scope["path"],
                query_string=scope.get("query_string", b"").decode(),
                client=scope.get("client", ["unknown"])[0] if scope.get("client") else "unknown"
            )
            
            # Wrap the send function to log response
            async def send_wrapper(message):
                if message["type"] == "http.response.start":
                    # Convert headers to string format to avoid JSON serialization issues
                    headers = {}
                    for key, value in message.get("headers", []):
                        if isinstance(key, bytes):
                            key = key.decode('utf-8')
                        if isinstance(value, bytes):
                            value = value.decode('utf-8')
                        headers[key] = value
                    
                    self.logger.info(
                        "Request completed",
                        request_id=request_id,
                        status_code=message["status"],
                        headers=headers
                    )
                await send(message)
            
            await self.app(scope, receive, send_wrapper)
        else:
            await self.app(scope, receive, send)

def log_database_operation(operation: str, table: str, **kwargs):
    """Log database operations"""
    logger = structlog.get_logger("database")
    logger.info(
        "Database operation",
        operation=operation,
        table=table,
        **kwargs
    )

def log_api_call(endpoint: str, method: str, **kwargs):
    """Log API calls"""
    logger = structlog.get_logger("api")
    logger.info(
        "API call",
        endpoint=endpoint,
        method=method,
        **kwargs
    )

def log_file_operation(operation: str, filename: str, **kwargs):
    """Log file operations"""
    logger = structlog.get_logger("file")
    logger.info(
        "File operation",
        operation=operation,
        filename=filename,
        **kwargs
    )

def log_error(error: Exception, context: str = "", **kwargs):
    """Log errors with context"""
    logger = structlog.get_logger("error")
    logger.error(
        "Error occurred",
        error_type=type(error).__name__,
        error_message=str(error),
        context=context,
        **kwargs
    )

def log_business_logic(action: str, **kwargs):
    """Log business logic operations"""
    logger = structlog.get_logger("business")
    logger.info(
        "Business logic",
        action=action,
        **kwargs
    )
