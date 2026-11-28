from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..enums import MovieCopyStatus
from ..models import Movie, MovieCopy


class MovieRepository:
    def __init__(self, db: Session):
        self.db = db

    def get(self, movie_id: UUID, *, lock: bool = False) -> Movie | None:
        statement = select(Movie).where(
            Movie.id == movie_id, Movie.deleted_at.is_(None)
        )
        if lock:
            statement = statement.with_for_update()
        return self.db.scalar(statement)

    def list(
        self,
        *,
        page: int,
        page_size: int,
        search: str | None = None,
        genre: str | None = None,
        available: bool | None = None,
    ) -> tuple[list[Movie], int]:
        statement = select(Movie).where(Movie.deleted_at.is_(None))
        if search:
            statement = statement.where(Movie.title.ilike(f"%{search}%"))
        if genre:
            statement = statement.where(Movie.genre.ilike(genre))
        if available is not None:
            available_copies = (
                select(MovieCopy.id)
                .where(
                    MovieCopy.movie_id == Movie.id,
                    MovieCopy.deleted_at.is_(None),
                    MovieCopy.status == MovieCopyStatus.AVAILABLE,
                )
                .exists()
            )
            statement = statement.where(
                available_copies if available else ~available_copies
            )

        total = (
            self.db.scalar(
                select(func.count()).select_from(statement.order_by(None).subquery())
            )
            or 0
        )
        items = self.db.scalars(
            statement.order_by(Movie.title, Movie.id)
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()
        return list(items), total

    def add(self, movie: Movie) -> None:
        self.db.add(movie)
        self.db.flush()
