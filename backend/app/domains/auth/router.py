from fastapi import APIRouter, status

from app.domains.users.dependencies import UserServiceDep
from app.domains.users.schemas import UserCreate, UserRead

from .dependencies import AccessToken, AuthServiceDep
from .schemas import LoginRequest, LogoutResponse, RefreshRequest, TokenPair

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def register(data: UserCreate, users: UserServiceDep):
    return users.create(data)


@router.post("/login", response_model=TokenPair)
def login(data: LoginRequest, auth: AuthServiceDep):
    return auth.login(data.email, data.password)


@router.post("/refresh", response_model=TokenPair)
def refresh(data: RefreshRequest, auth: AuthServiceDep):
    return auth.refresh(data.refresh_token)


@router.post("/logout", response_model=LogoutResponse)
def logout(auth: AuthServiceDep, token: AccessToken):
    auth.logout(token)
    return LogoutResponse()
