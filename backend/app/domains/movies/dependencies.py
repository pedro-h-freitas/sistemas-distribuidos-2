from typing import Annotated
from uuid import UUID

from fastapi import Depends

from app.core.database import SessionDep

from .exceptions import CopyNotFoundError, MovieNotFoundError
from .models import Movie, MovieCopy
from .services import MovieCopyService, MovieService


def get_movie_service(db: SessionDep) -> MovieService:
    return MovieService(db)


MovieServiceDep = Annotated[MovieService, Depends(get_movie_service)]


def get_movie(
    movie_id: UUID,
    service: MovieServiceDep,
) -> Movie:
    movie = service.get(movie_id)

    if movie.deleted_at is not None:
        raise MovieNotFoundError()

    return movie


MovieDep = Annotated[Movie, Depends(get_movie)]


def get_copy_service(db: SessionDep) -> MovieCopyService:
    return MovieCopyService(db)


MovieCopyServiceDep = Annotated[MovieCopyService, Depends(get_copy_service)]


def get_movie_copy(
    copy_id: UUID,
    service: MovieCopyServiceDep,
) -> MovieCopy:
    copy = service.get(copy_id)

    if copy.deleted_at is not None:
        raise CopyNotFoundError()

    return copy


MovieCopyDep = Annotated[MovieCopy, Depends(get_movie_copy)]
