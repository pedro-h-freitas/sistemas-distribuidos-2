from fastapi import APIRouter, Query, status

from app.domains.auth.dependencies import CurrentUser, Employee

from app.domains.users.enums import UserRole

from ..enums import MovieCopyStatus
from ..dependencies import MovieDep, MovieServiceDep
from ..schemas import (
    MovieCopiesCreate,
    MovieCopyRead,
    MovieCreate,
    MoviePage,
    MovieRead,
    MovieUpdate,
)

router = APIRouter(prefix="/movies", tags=["movies"])


@router.get("/", response_model=MoviePage)
def list_movies(
    service: MovieServiceDep,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(default=None, min_length=1),
    genre: str | None = Query(default=None, min_length=1),
    available: bool | None = None,
) -> MoviePage:
    items, total = service.list(
        page=page,
        page_size=page_size,
        search=search,
        genre=genre,
        available=available,
    )
    return MoviePage(items=items, total=total, page=page, page_size=page_size)


@router.get("/{movie_id}", response_model=MovieRead)
def get_movie(movie: MovieDep):
    return movie


@router.post("/", response_model=MovieRead, status_code=status.HTTP_201_CREATED)
def create_movie(data: MovieCreate, service: MovieServiceDep, _: Employee):
    return service.create(data)


@router.patch("/{movie_id}", response_model=MovieRead)
def update_movie(
    movie: MovieDep, data: MovieUpdate, service: MovieServiceDep, _: Employee
):
    return service.update(movie, data)


@router.delete("/{movie_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_movie(movie: MovieDep, service: MovieServiceDep, _: Employee) -> None:
    service.disable(movie)


@router.get("/{movie_id}/copies", response_model=list[MovieCopyRead])
def get_movie_copies(movie: MovieDep, service: MovieServiceDep, user: CurrentUser):
    copies = service.list_copies(movie)
    if user.role == UserRole.EMPLOYEE:
        return copies
    return [copy for copy in copies if copy.status == MovieCopyStatus.AVAILABLE]


@router.post(
    "/{movie_id}/copies",
    response_model=list[MovieCopyRead],
    status_code=status.HTTP_201_CREATED,
)
def create_movie_copies(
    movie: MovieDep,
    data: MovieCopiesCreate,
    service: MovieServiceDep,
    _: Employee,
):
    return service.create_copies(movie, data)
