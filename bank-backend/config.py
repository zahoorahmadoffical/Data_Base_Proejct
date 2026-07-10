import os

class Config:
    BASE_DIR = os.path.abspath(os.path.dirname(__file__))
    SQLALCHEMY_DATABASE_URI = os.getenv(
        "DATABASE_URL",
        f"sqlite:///{os.path.join(BASE_DIR, 'nbms.db')}"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "nbms-dev-secret-change-me-2026-keep-local")

    cors_origins = os.getenv("CORS_ORIGINS")
    CORS_ORIGINS = (
        [origin.strip() for origin in cors_origins.split(",") if origin.strip()]
        if cors_origins
        else [
            "http://localhost:5000",
            "http://127.0.0.1:5000",
            "http://localhost:8000",
            "http://127.0.0.1:8000",
            "null",
        ]
    )

    DEBUG = os.getenv("FLASK_DEBUG", "false").lower() == "true"
