import os
from typing import List

class Settings:
    # API Settings
    API_KEY: str = os.getenv("API_KEY", "")
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", os.getenv("API_KEY", ""))
    
    # CORS Settings
    ALLOWED_ORIGINS: List[str] = os.getenv(
        "ALLOWED_ORIGINS", 
        "http://localhost:3000,http://localhost:3001"
    ).split(",")
    
    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "your-secret-key-change-this")
    
    # Rate Limiting
    RATE_LIMIT_REQUESTS: int = int(os.getenv("RATE_LIMIT_REQUESTS", "100"))
    RATE_LIMIT_PERIOD: int = int(os.getenv("RATE_LIMIT_PERIOD", "3600"))
    
    # File Upload
    MAX_UPLOAD_SIZE: int = int(os.getenv("MAX_UPLOAD_SIZE", "10485760"))  # 10MB
    ALLOWED_FILE_TYPES: List[str] = ["application/pdf"]
    
    # LaTeX Compilation
    LATEX_TIMEOUT: int = int(os.getenv("LATEX_TIMEOUT", "30"))
    LATEX_OUTPUT_DIR: str = os.getenv("LATEX_OUTPUT_DIR", "backend/latex_resume_generator/output")
    
    # AWS Settings (optional - for S3 storage)
    AWS_ACCESS_KEY_ID: str = os.getenv("AWS_ACCESS_KEY_ID", "")
    AWS_SECRET_ACCESS_KEY: str = os.getenv("AWS_SECRET_ACCESS_KEY", "")
    AWS_S3_BUCKET: str = os.getenv("AWS_S3_BUCKET", "")
    AWS_REGION: str = os.getenv("AWS_REGION", "us-east-1")
    USE_S3: bool = os.getenv("USE_S3", "false").lower() == "true"
    
    # Application Settings
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    DEBUG: bool = os.getenv("DEBUG", "false").lower() == "true"
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")
    
    # Sentry (optional)
    SENTRY_DSN: str = os.getenv("SENTRY_DSN", "")
    
    # Redis (optional - for caching)
    REDIS_URL: str = os.getenv("REDIS_URL", "")
    CACHE_TTL: int = int(os.getenv("CACHE_TTL", "3600"))  # 1 hour

settings = Settings() 