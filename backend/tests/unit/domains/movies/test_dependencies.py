from unittest.mock import patch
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


def test_get_movie_returns_active(db_mock):
    movie = Movie(id=uuid4(), title="Filme")
    with patch("app.domains.movies.dependencies.MovieRepository") as repo:
        repo.return_value.get.return_value = movie
        assert get_movie(movie.id, db_mock) is movie
        repo.return_value.get.assert_called_once_with(movie.id)


@pytest.mark.parametrize("deleted", [False, True])
def test_get_movie_rejects_missing_or_deleted(db_mock, deleted):
    movie = Movie(id=uuid4(), title="Filme") if deleted else None
    if movie:
        from datetime import UTC, datetime

        movie.deleted_at = datetime.now(UTC)
    with patch("app.domains.movies.dependencies.MovieRepository") as repo:
        repo.return_value.get.return_value = movie
        with pytest.raises(MovieNotFoundError):
            get_movie(uuid4(), db_mock)


def test_get_copy_returns_active(db_mock):
    copy = MovieCopy(id=uuid4(), movie_id=uuid4())
    with patch("app.domains.movies.dependencies.MovieCopyRepository") as repo:
        repo.return_value.get.return_value = copy
        assert get_movie_copy(copy.id, db_mock) is copy


@pytest.mark.parametrize("deleted", [False, True])
def test_get_copy_rejects_missing_or_deleted(db_mock, deleted):
    copy = MovieCopy(id=uuid4(), movie_id=uuid4()) if deleted else None
    if copy:
        from datetime import UTC, datetime

        copy.deleted_at = datetime.now(UTC)
    with patch("app.domains.movies.dependencies.MovieCopyRepository") as repo:
        repo.return_value.get.return_value = copy
        with pytest.raises(CopyNotFoundError):
            get_movie_copy(uuid4(), db_mock)


def test_service_dependencies_use_same_session(db_mock):
    assert get_movie_service(db_mock).db is db_mock
    assert get_copy_service(db_mock).db is db_mock
