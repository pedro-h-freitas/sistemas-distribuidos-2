from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.database import SessionDep
from app.domains.users.models import AppUser, UserRole

from .exceptions import InsufficientPermissionsError, InvalidTokenError
from .service import AuthService

bearer = HTTPBearer(auto_error=False)


def get_auth_service(db: SessionDep) -> AuthService:
    return AuthService(db)


AuthServiceDep = Annotated[AuthService, Depends(get_auth_service)]


def get_access_token(
    credentials: Annotated[
        HTTPAuthorizationCredentials | None,
        Depends(bearer),
    ],
) -> str:
    if (
        credentials is None
        or credentials.scheme.lower() != "bearer"
        or not credentials.credentials
    ):
        raise InvalidTokenError()

    return credentials.credentials


AccessToken = Annotated[str, Depends(get_access_token)]


def get_current_user(
    auth: AuthServiceDep,
    token: AccessToken,
) -> AppUser:
    return auth.current_user(token)


CurrentUser = Annotated[AppUser, Depends(get_current_user)]


def require_role(*roles: UserRole):
    def dependency(user: CurrentUser) -> AppUser:
        if user.role not in roles:
            raise InsufficientPermissionsError()

        return user

    return dependency


Customer = Annotated[
    AppUser,
    Depends(require_role(UserRole.CUSTOMER)),
]

Employee = Annotated[
    AppUser,
    Depends(require_role(UserRole.EMPLOYEE)),
]
