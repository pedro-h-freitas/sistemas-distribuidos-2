from fastapi import APIRouter

from .copies import router as copies_router
from .movies import router as movies_router

router = APIRouter()

router.include_router(copies_router)
router.include_router(movies_router)
