from uuid import UUID

from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session, selectinload

from app.domains.movies.models import Movie, MovieCopy
from app.domains.users.models import AppUser

from .models import Rental, RentalItem


class RentalRepository:
    def __init__(self, db: Session):
        self.db = db

    def add(self, rental: Rental) -> None:
        self.db.add(rental)

    def get_by_id(self, rental_id: UUID) -> Rental | None:
        stmt = (
            select(Rental)
            .options(
                selectinload(Rental.items)
                .selectinload(RentalItem.copy)
                .selectinload(MovieCopy.movie)
            )
            .where(Rental.id == rental_id)
        )
        return self.db.scalar(stmt)

    def get_for_update(self, rental_id: UUID) -> Rental | None:
        stmt = (
            select(Rental)
            .where(Rental.id == rental_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
        return self.db.scalar(stmt)

    def get_active_by_user(self, user_id: UUID) -> Rental | None:
        stmt = (
            select(Rental)
            .options(
                selectinload(Rental.items)
                .selectinload(RentalItem.copy)
                .selectinload(MovieCopy.movie)
            )
            .where(Rental.user_id == user_id, Rental.returned_at.is_(None))
        )
        return self.db.scalar(stmt)

    def lock_user(self, user_id: UUID) -> None:
        # Serializa operações de criação para o mesmo cliente no PostgreSQL.
        self.db.scalar(select(AppUser).where(AppUser.id == user_id).with_for_update())

    def get_copies_for_update(self, copy_ids: list[UUID]) -> list[MovieCopy]:
        # Ordenação determinística reduz o risco de deadlocks.
        stmt = (
            select(MovieCopy)
            .join(Movie, Movie.id == MovieCopy.movie_id)
            .where(
                MovieCopy.id.in_(copy_ids),
                MovieCopy.deleted_at.is_(None),
                Movie.deleted_at.is_(None),
            )
            .order_by(MovieCopy.id)
            .with_for_update(of=MovieCopy)
            .execution_options(populate_existing=True)
        )
        return list(self.db.scalars(stmt).all())

    def get_copies_by_ids_for_update(self, copy_ids: list[UUID]) -> list[MovieCopy]:
        # Na devolução, não filtra registros desativados; eles fazem parte do histórico.
        stmt = (
            select(MovieCopy)
            .where(MovieCopy.id.in_(copy_ids))
            .order_by(MovieCopy.id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
        return list(self.db.scalars(stmt).all())

    def list(
        self,
        *,
        page: int,
        page_size: int,
        user_id: UUID | None = None,
        status: str | None = None,
    ) -> tuple[list[Rental], int]:
        filters = []
        if user_id is not None:
            filters.append(Rental.user_id == user_id)
        if status == "active":
            filters.append(Rental.returned_at.is_(None))
        elif status == "returned":
            filters.append(Rental.returned_at.is_not(None))

        base: Select[tuple[Rental]] = select(Rental).where(*filters)
        total = (
            self.db.scalar(select(func.count()).select_from(Rental).where(*filters))
            or 0
        )
        stmt = (
            base.options(
                selectinload(Rental.items)
                .selectinload(RentalItem.copy)
                .selectinload(MovieCopy.movie)
            )
            .order_by(Rental.rented_at.desc(), Rental.id.desc())
            .limit(page_size)
            .offset((page - 1) * page_size)
        )
        return list(self.db.scalars(stmt).all()), total
