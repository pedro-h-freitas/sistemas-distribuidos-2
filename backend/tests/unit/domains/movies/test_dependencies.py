from datetime import UTC, datetime
from unittest.mock import MagicMock
from uuid import uuid4

import pytest

from app.domains.movies.dependencies import (
    get_copy_service,
    get_movie,
    get_movie_copy,
    get_movie_service,
)
from app.domains.movies.exceptions import CopyNotFoundError, MovieNotFoundError
from app.domains.movies.models import Movie, MovieCopy


def test_get_movie_returns_active():
    movie = Movie(id=uuid4(), title="Filme")
    service = MagicMock()
    service.get.return_value = movie

    assert get_movie(movie.id, service) is movie
    service.get.assert_called_once_with(movie.id)


def test_get_movie_rejects_missing():
    service = MagicMock()
    movie_id = uuid4()
    service.get.side_effect = MovieNotFoundError()

    with pytest.raises(MovieNotFoundError):
        get_movie(movie_id, service)

    service.get.assert_called_once_with(movie_id)


def test_get_movie_rejects_deleted():
    movie = Movie(
        id=uuid4(),
        title="Filme",
        deleted_at=datetime.now(UTC),
    )
    service = MagicMock()
    service.get.return_value = movie

    with pytest.raises(MovieNotFoundError):
        get_movie(movie.id, service)

    service.get.assert_called_once_with(movie.id)


def test_get_copy_returns_active():
    copy = MovieCopy(id=uuid4(), movie_id=uuid4())
    service = MagicMock()
    service.get.return_value = copy

    assert get_movie_copy(copy.id, service) is copy
    service.get.assert_called_once_with(copy.id)


def test_get_copy_rejects_missing():
    service = MagicMock()
    copy_id = uuid4()
    service.get.side_effect = CopyNotFoundError()

    with pytest.raises(CopyNotFoundError):
        get_movie_copy(copy_id, service)

    service.get.assert_called_once_with(copy_id)


def test_get_copy_rejects_deleted():
    copy = MovieCopy(
        id=uuid4(),
        movie_id=uuid4(),
        deleted_at=datetime.now(UTC),
    )
    service = MagicMock()
    service.get.return_value = copy

    with pytest.raises(CopyNotFoundError):
        get_movie_copy(copy.id, service)

    service.get.assert_called_once_with(copy.id)


def test_service_dependencies_use_same_session(db_mock):
    assert get_movie_service(db_mock).db is db_mock
    assert get_copy_service(db_mock).db is db_mock
