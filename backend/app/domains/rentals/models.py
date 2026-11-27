from datetime import datetime
from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.models import Base, TimestampMixin, uuid_pk
from app.core.security import utcnow

if TYPE_CHECKING:
    from app.domains.movies.models import MovieCopy
    from app.domains.users.models import AppUser


class Rental(Base, TimestampMixin):
    __tablename__ = "rentals"

    id: Mapped[UUID] = uuid_pk()

    user_id: Mapped[UUID] = mapped_column(
        ForeignKey("app_users.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )

    rented_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utcnow,
        nullable=False,
    )

    returned_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    user: Mapped["AppUser"] = relationship(
        "AppUser",
    )

    items: Mapped[list["RentalItem"]] = relationship(
        "RentalItem",
        back_populates="rental",
    )

    @property
    def is_active(self) -> bool:
        return self.returned_at is None

    __table_args__ = (
        CheckConstraint(
            "returned_at IS NULL OR returned_at >= rented_at",
            name="ck_rentals_returned_after_rented",
        ),
        Index(
            "uq_rentals_active_user",
            "user_id",
            unique=True,
            postgresql_where=text("returned_at IS NULL"),
            sqlite_where=text("returned_at IS NULL"),
        ),
    )


class RentalItem(Base):
    __tablename__ = "rental_items"

    id: Mapped[UUID] = uuid_pk()

    rental_id: Mapped[UUID] = mapped_column(
        ForeignKey("rentals.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )

    copy_id: Mapped[UUID] = mapped_column(
        ForeignKey("movie_copies.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )

    rental: Mapped["Rental"] = relationship(
        "Rental",
        back_populates="items",
    )

    copy: Mapped["MovieCopy"] = relationship(
        "MovieCopy",
    )

    @property
    def movie_title(self) -> str:
        return self.copy.movie.title

    __table_args__ = (
        UniqueConstraint(
            "rental_id",
            "copy_id",
            name="uq_rental_items_rental_copy",
        ),
    )
