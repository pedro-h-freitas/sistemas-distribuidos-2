from fastapi import APIRouter

from app.domains.auth.router import router as auth_router
from app.domains.movies.routers import router as movies_router
from app.domains.rentals.router import router as rentals_router
from app.domains.users.router import router as users_router

api_router = APIRouter()


api_router.include_router(auth_router)
api_router.include_router(movies_router)
api_router.include_router(users_router)

api_router.include_router(rentals_router)
