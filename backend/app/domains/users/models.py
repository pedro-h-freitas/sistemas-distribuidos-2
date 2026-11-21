from typing import TYPE_CHECKING

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.models import Base, SoftDeleteMixin, TimestampMixin, enum_column, uuid_pk

from .enums import UserRole

if TYPE_CHECKING:
    from app.domains.auth.models import AuthSession
    from app.domains.rentals.models import Rental


class AppUser(Base, TimestampMixin, SoftDeleteMixin):
    __tablename__ = "app_users"

    id: Mapped[int] = uuid_pk()
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(
        String(255), unique=True, index=True, nullable=False
    )
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = enum_column(
        UserRole, "user_role_enum", default=UserRole.CUSTOMER
    )

    sessions: Mapped[list["AuthSession"]] = relationship(
        "AuthSession",
        back_populates="user",
        passive_deletes=True,
    )
    rentals: Mapped[list["Rental"]] = relationship(
        "Rental",
        back_populates="user",
    )
