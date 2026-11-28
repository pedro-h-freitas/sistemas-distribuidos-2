from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..enums import MovieCopyStatus
from ..models import Movie, MovieCopy


class MovieCopyRepository:
    def __init__(self, db: Session):
        self.db = db

    def get(self, copy_id: UUID, *, lock: bool = False) -> MovieCopy | None:
        statement = (
            select(MovieCopy)
            .join(Movie, Movie.id == MovieCopy.movie_id)
            .where(
                MovieCopy.id == copy_id,
                MovieCopy.deleted_at.is_(None),
                Movie.deleted_at.is_(None),
            )
        )
        if lock:
            statement = statement.with_for_update(of=MovieCopy)
        return self.db.scalar(statement)

    def list_by_movie(self, movie_id: UUID) -> list[MovieCopy]:
        return list(
            self.db.scalars(
                select(MovieCopy)
                .where(
                    MovieCopy.movie_id == movie_id,
                    MovieCopy.deleted_at.is_(None),
                )
                .order_by(MovieCopy.id)
            ).all()
        )

    def has_rented_copies(self, movie_id: UUID) -> bool:
        return bool(
            self.db.scalar(
                select(
                    select(MovieCopy.id)
                    .where(
                        MovieCopy.movie_id == movie_id,
                        MovieCopy.deleted_at.is_(None),
                        MovieCopy.status == MovieCopyStatus.RENTED,
                    )
                    .exists()
                )
            )
        )

    def add_all(self, copies: list[MovieCopy]) -> None:
        self.db.add_all(copies)
        self.db.flush()
