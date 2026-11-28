from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.exceptions_handlers import register_exception_handlers

from .core.api_router import api_router
from .core.config import settings

app = FastAPI(
    title="Locadora API",
    description="API do sistema de locadora.",
    version="0.1.0",
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[str(origin).rstrip("/") for origin in settings.cors_origins],
    allow_credentials=False,
    allow_methods="*",
    allow_headers=["Content-Type", "Authorization"],
)


register_exception_handlers(app)


app.include_router(
    api_router,
    prefix="/api/v1",
)
