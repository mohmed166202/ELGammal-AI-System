from pydantic_settings import BaseSettings
from typing import Optional
import os

class Settings(BaseSettings):
    # Database
    database_url: str = "sqlite:///./inventory.db"  # Default to SQLite for dev
    
    # Security
    secret_key: str = "CHANGE-THIS-SECRET-KEY-IN-PRODUCTION"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    
    # File Upload
    max_file_size: int = 10 * 1024 * 1024  # 10MB
    allowed_file_types: list = [".csv", ".xlsx", ".xls"]
    upload_folder: str = "uploads"
    
    # CORS
    allowed_origins: list = ["http://localhost:3000", "http://127.0.0.1:3000"]
    
    # Environment
    environment: str = "development"
    debug: bool = True

    # AI / LLM Settings
    llm_gateway_url: str = "http://localhost:11434/api/generate"  # Ollama default
    llm_model: str = "llama3.1:8b"  # Model identifier at LLM gateway
    llm_temperature: float = 0.2
    ai_enable_generation: bool = False  # Set True to enable LLM answers

    # Vector Store Provider ("file" for local npy/json, "pgvector" for Postgres)
    vector_store_provider: str = "file"
    rag_top_k: int = 4
    embedding_dim: int = 384

    # PgVector settings (used when vector_store_provider="pgvector")
    vector_store_pg_url: str = "postgresql+psycopg2://postgres:postgres@localhost:5432/elgammal_vectors"
    vector_store_pg_table: str = "ai_vectors"
    
    class Config:
        env_file = ".env"

# Create settings instance
settings = Settings()

# Ensure upload directory exists
os.makedirs(settings.upload_folder, exist_ok=True)
