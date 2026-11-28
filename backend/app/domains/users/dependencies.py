from typing import Annotated

from fastapi import Depends

from app.core.database import SessionDep

from .service import UserService


def get_user_service(db: SessionDep) -> UserService:
    return UserService(db)


UserServiceDep = Annotated[UserService, Depends(get_user_service)]
