from __future__ import annotations

from uuid import UUID

from sqlalchemy.orm import Session

from app.core.security import utcnow

from ..enums import MovieCopyStatus
from ..exceptions import (
    CopyStatusManagedByRentalsError,
    MovieHasActiveRentalsError,
    MovieNotFoundError,
)
from ..models import Movie, MovieCopy
from ..repositories import MovieCopyRepository, MovieRepository
from ..schemas import MovieCopiesCreate, MovieCreate, MovieUpdate


class MovieService:
    def __init__(self, db: Session):
        self.db = db
        self.movies = MovieRepository(db)
        self.copies = MovieCopyRepository(db)

    def list(
        self,
        *,
        page: int,
        page_size: int,
        search: str | None = None,
        genre: str | None = None,
        available: bool | None = None,
    ) -> tuple[list[Movie], int]:
        return self.movies.list(
            page=page,
            page_size=page_size,
            search=search,
            genre=genre,
            available=available,
        )

    def get(self, movie_id: UUID) -> Movie:
        movie = self.movies.get(movie_id)
        if movie is None:
            raise MovieNotFoundError()
        return movie

    def create(self, data: MovieCreate) -> Movie:
        movie = Movie(**data.model_dump(by_alias=False))
        try:
            self.movies.add(movie)
            self.db.commit()
            self.db.refresh(movie)
            return movie
        except Exception:
            self.db.rollback()
            raise

    def update(self, movie: Movie, data: MovieUpdate) -> Movie:
        try:
            for name, value in data.model_dump(
                exclude_unset=True, by_alias=False
            ).items():
                setattr(movie, name, value)
            self.db.commit()
            self.db.refresh(movie)
            return movie
        except Exception:
            self.db.rollback()
            raise

    def disable(self, movie: Movie) -> None:
        try:
            if self.copies.has_rented_copies(movie.id):
                raise MovieHasActiveRentalsError()
            movie.deleted_at = utcnow()
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise

    def list_copies(self, movie: Movie) -> list[MovieCopy]:
        return self.copies.list_by_movie(movie.id)

    def create_copies(self, movie: Movie, data: MovieCopiesCreate) -> list[MovieCopy]:
        if data.status == MovieCopyStatus.RENTED:
            raise CopyStatusManagedByRentalsError()
        try:
            copies = [
                MovieCopy(movie_id=movie.id, status=data.status)
                for _ in range(data.quantity)
            ]
            self.copies.add_all(copies)
            self.db.commit()
            for copy in copies:
                self.db.refresh(copy)
            return copies
        except Exception:
            self.db.rollback()
            raise
