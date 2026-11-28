from pydantic import Field

from app.core.schemas import APIModel


class LoginRequest(APIModel):
    email: str
    password: str


class RefreshRequest(APIModel):
    refresh_token: str = Field(min_length=1)


class TokenPair(APIModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class LogoutResponse(APIModel):
    detail: str = "Sessão encerrada"
