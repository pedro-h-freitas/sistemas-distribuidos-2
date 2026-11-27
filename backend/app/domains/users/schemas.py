from datetime import datetime
from uuid import UUID

from pydantic import ConfigDict, EmailStr, Field, field_validator

from app.core.schemas import APIModel

from .models import UserRole


class UserCreate(APIModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

    @field_validator("name")
    @classmethod
    def clean_name(cls, name: str) -> str:
        name = name.strip()
        if len(name) < 2:
            raise ValueError("O nome precisa ter pelo menos 2 caracteres")
        return name


class UserUpdate(APIModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    email: EmailStr | None = None

    @field_validator("name")
    @classmethod
    def clean_name(cls, name: str | None) -> str | None:
        if name is None:
            return None
        name = name.strip()
        if len(name) < 2:
            raise ValueError("O nome precisa ter pelo menos 2 caracteres")
        return name


class UserRead(APIModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    email: EmailStr
    role: UserRole
    created_at: datetime
    deleted_at: datetime | None


class UserList(APIModel):
    items: list[UserRead]
    total: int
    page: int
    page_size: int
