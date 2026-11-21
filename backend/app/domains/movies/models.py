from datetime import date
from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import (
    CheckConstraint,
    Date,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.models import (
    Base,
    SoftDeleteMixin,
    TimestampMixin,
    enum_column,
    uuid_pk,
)

from .enums import MovieCopyStatus

if TYPE_CHECKING:
    from app.domains.rentals.models import RentalItem


class Movie(Base, TimestampMixin, SoftDeleteMixin):
    __tablename__ = "movies"

    id: Mapped[UUID] = uuid_pk()

    title: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        index=True,
    )

    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    release_date: Mapped[date | None] = mapped_column(
        Date,
        nullable=True,
    )

    duration_minutes: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    genre: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    copies: Mapped[list["MovieCopy"]] = relationship(
        "MovieCopy",
        back_populates="movie",
        passive_deletes=True,
    )

    __table_args__ = (
        CheckConstraint(
            "duration_minutes > 0",
            name="ck_movies_duration_positive",
        ),
    )


class MovieCopy(Base, TimestampMixin, SoftDeleteMixin):
    __tablename__ = "movie_copies"

    id: Mapped[UUID] = uuid_pk()

    movie_id: Mapped[UUID] = mapped_column(
        ForeignKey("movies.id", ondelete="RESTRICT"),
        nullable=False,
    )

    status: Mapped[MovieCopyStatus] = enum_column(
        MovieCopyStatus,
        name="movie_copy_status_enum",
        default=MovieCopyStatus.AVAILABLE,
    )

    movie: Mapped["Movie"] = relationship(
        "Movie",
        back_populates="copies",
    )
    rental_items: Mapped[list["RentalItem"]] = relationship(
        "RentalItem",
        back_populates="copy",
    )

    __table_args__ = (Index("ix_movie_copies_movie_id_status", "movie_id", "status"),)
