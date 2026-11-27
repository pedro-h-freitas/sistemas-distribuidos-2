from unittest.mock import Mock
from uuid import uuid4

from app.domains.movies.enums import MovieCopyStatus
from app.domains.movies.models import Movie, MovieCopy
from app.domains.movies.routers import movies as movie_routes
from app.domains.movies.schemas import (
    MovieCopiesCreate,
    MovieCreate,
    MovieUpdate,
)
from app.domains.users.enums import UserRole


def test_list_movies_delegates_and_builds_page():
    service = Mock()
    movie = Movie(id=uuid4(), title="Filme")
    service.list.return_value = ([movie], 1)
    result = movie_routes.list_movies(
        service, page=2, page_size=5, search="fil", genre="Drama", available=True
    )
    assert result.total == 1 and result.page == 2 and result.page_size == 5
    assert result.items[0].id == movie.id
    service.list.assert_called_once_with(
        page=2, page_size=5, search="fil", genre="Drama", available=True
    )


def test_movie_route_delegations():
    movie = Movie(id=uuid4(), title="Filme")
    copy = MovieCopy(id=uuid4(), movie_id=movie.id)
    service = Mock()
    service.create.return_value = movie
    service.update.return_value = movie
    service.list_copies.return_value = [copy]
    service.create_copies.return_value = [copy]
    assert movie_routes.get_movie(movie) is movie
    assert movie_routes.create_movie(MovieCreate(title="Filme"), service, None) is movie
    assert (
        movie_routes.update_movie(movie, MovieUpdate(title="Outro"), service, None)
        is movie
    )
    movie_routes.delete_movie(movie, service, None)
    service.disable.assert_called_once_with(movie)
    assert movie_routes.get_movie_copies(
        movie, service, Mock(role=UserRole.EMPLOYEE)
    ) == [copy]
    assert movie_routes.create_movie_copies(
        movie, MovieCopiesCreate(quantity=1), service, None
    ) == [copy]


def test_customer_only_sees_available_copies():
    movie = Movie(id=uuid4(), title="Filme")
    copies = [
        MovieCopy(id=uuid4(), movie_id=movie.id, status=status)
        for status in MovieCopyStatus
    ]
    service = Mock()
    service.list_copies.return_value = copies
    assert movie_routes.get_movie_copies(
        movie, service, Mock(role=UserRole.CUSTOMER)
    ) == [copies[0]]
    assert (
        movie_routes.get_movie_copies(movie, service, Mock(role=UserRole.EMPLOYEE))
        == copies
    )
