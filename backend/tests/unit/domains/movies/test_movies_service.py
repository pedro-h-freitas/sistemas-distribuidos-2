from unittest.mock import Mock
from uuid import uuid4

import pytest

from app.domains.movies.enums import MovieCopyStatus as Status
from app.domains.movies.exceptions import (
    CopyStatusManagedByRentalsError,
    MovieHasActiveRentalsError,
    MovieNotFoundError,
)
from app.domains.movies.models import Movie, MovieCopy
from app.domains.movies.schemas import (
    MovieCopiesCreate,
    MovieCreate,
    MovieUpdate,
)
from app.domains.movies.services import MovieService


@pytest.fixture
def movie_service(db_mock):
    return MovieService(db_mock)


@pytest.fixture
def movie():
    return Movie(id=uuid4(), title="Original", genre="Drama")


@pytest.fixture
def copy(movie):
    return MovieCopy(id=uuid4(), movie_id=movie.id, status=Status.AVAILABLE)


def test_list_delegates_all_filters(movie_service):
    movie_service.movies.list = Mock(return_value=(["movie"], 1))
    assert movie_service.list(
        page=2, page_size=5, search="abc", genre="Drama", available=True
    ) == (["movie"], 1)
    movie_service.movies.list.assert_called_once_with(
        page=2, page_size=5, search="abc", genre="Drama", available=True
    )


def test_movie_get_found(movie_service, movie):
    movie_service.movies.get = Mock(return_value=movie)
    assert movie_service.get(movie.id) is movie


def test_movie_get_missing(movie_service):
    movie_service.movies.get = Mock(return_value=None)
    with pytest.raises(MovieNotFoundError):
        movie_service.get(uuid4())


def test_create_movie_commits_and_refreshes(movie_service):
    data = MovieCreate(title="Novo", duration_minutes=125, genre="Ação")
    result = movie_service.create(data)
    assert result.title == "Novo" and result.duration_minutes == 125
    movie_service.db.commit.assert_called_once()
    movie_service.db.refresh.assert_called_once_with(result)


def test_create_movie_rolls_back(movie_service):
    movie_service.db.commit.side_effect = RuntimeError("failure")
    with pytest.raises(RuntimeError):
        movie_service.create(MovieCreate(title="Novo"))
    movie_service.db.rollback.assert_called_once()


def test_update_movie_only_supplied_fields(movie_service, movie):
    result = movie_service.update(
        movie, MovieUpdate(title="Alterado", description=None)
    )
    assert result is movie and movie.title == "Alterado"
    assert movie.genre == "Drama" and movie.description is None
    movie_service.db.commit.assert_called_once()
    movie_service.db.refresh.assert_called_once_with(movie)


def test_update_movie_rolls_back(movie_service, movie):
    movie_service.db.commit.side_effect = RuntimeError("failure")
    with pytest.raises(RuntimeError):
        movie_service.update(movie, MovieUpdate(title="Alterado"))
    movie_service.db.rollback.assert_called_once()


def test_disable_movie(movie_service, movie):
    movie_service.copies.has_rented_copies = Mock(return_value=False)
    movie_service.disable(movie)
    assert movie.deleted_at is not None
    movie_service.db.commit.assert_called_once()


def test_disable_movie_with_rentals_rolls_back(movie_service, movie):
    movie_service.copies.has_rented_copies = Mock(return_value=True)
    with pytest.raises(MovieHasActiveRentalsError):
        movie_service.disable(movie)
    assert movie.deleted_at is None
    movie_service.db.rollback.assert_called_once()
    movie_service.db.commit.assert_not_called()


def test_disable_movie_db_failure_rolls_back(movie_service, movie):
    movie_service.copies.has_rented_copies = Mock(return_value=False)
    movie_service.db.commit.side_effect = RuntimeError("failure")
    with pytest.raises(RuntimeError):
        movie_service.disable(movie)
    movie_service.db.rollback.assert_called_once()


def test_list_copies_delegates(movie_service, movie, copy):
    movie_service.copies.list_by_movie = Mock(return_value=[copy])
    assert movie_service.list_copies(movie) == [copy]
    movie_service.copies.list_by_movie.assert_called_once_with(movie.id)


@pytest.mark.parametrize("status", [Status.AVAILABLE, Status.MAINTENANCE])
def test_create_copies_batch(movie_service, movie, status):
    result = movie_service.create_copies(
        movie, MovieCopiesCreate(quantity=3, status=status)
    )
    assert len(result) == 3
    assert all(x.movie_id == movie.id and x.status == status for x in result)
    movie_service.db.add_all.assert_called_once_with(result)
    movie_service.db.flush.assert_called_once()
    movie_service.db.commit.assert_called_once()
    assert movie_service.db.refresh.call_count == 3


def test_create_rented_copies_rejected(movie_service, movie):
    with pytest.raises(CopyStatusManagedByRentalsError):
        movie_service.create_copies(movie, MovieCopiesCreate(status=Status.RENTED))
    movie_service.db.commit.assert_not_called()


def test_create_copies_rolls_back(movie_service, movie):
    movie_service.db.commit.side_effect = RuntimeError("failure")
    with pytest.raises(RuntimeError):
        movie_service.create_copies(movie, MovieCopiesCreate(quantity=2))
    movie_service.db.rollback.assert_called_once()


def test_update_movie_maps_camel_case_to_orm_attributes(movie_service, movie):
    from datetime import date

    result = movie_service.update(
        movie, MovieUpdate(durationMinutes=110, releaseDate="2020-05-01")
    )
    assert result.duration_minutes == 110
    assert result.release_date == date(2020, 5, 1)
    assert not hasattr(result, "durationMinutes")
    assert not hasattr(result, "releaseDate")
