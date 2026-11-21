from uuid import uuid4

import pytest

from app.domains.movies.models import Movie
from app.domains.movies.repositories import MovieRepository


def compiled(statement):
    return str(statement.compile(compile_kwargs={"literal_binds": True})).lower()


def test_movie_get_filters_soft_deleted(db_mock):
    movie_id = uuid4()
    MovieRepository(db_mock).get(movie_id)
    query = compiled(db_mock.scalar.call_args.args[0])
    assert "movies.deleted_at is null" in query
    assert movie_id.hex in query
    assert "for update" not in query


def test_movie_get_can_lock(db_mock):
    MovieRepository(db_mock).get(uuid4(), lock=True)
    assert db_mock.scalar.call_args.args[0]._for_update_arg is not None


def test_movie_list_filters_pagination_and_count(db_mock):
    movies = [Movie(id=uuid4(), title="Alpha")]
    db_mock.scalar.return_value = 3
    db_mock.scalars.return_value.all.return_value = movies
    result = MovieRepository(db_mock).list(
        page=2, page_size=5, search="alpha", genre="Drama", available=True
    )
    assert result == (movies, 3)
    sql = compiled(db_mock.scalars.call_args.args[0])
    assert "ilike" in sql or "lower(" in sql
    assert "alpha" in sql and "drama" in sql
    assert "exists" in sql and "available" in sql
    assert "offset 5" in sql and "limit 5" in sql
    assert "deleted_at is null" in sql
    assert "count" in compiled(db_mock.scalar.call_args.args[0])


@pytest.mark.parametrize("available", [True, False])
def test_movie_list_available_filter(db_mock, available):
    db_mock.scalar.return_value = None
    db_mock.scalars.return_value.all.return_value = []
    assert MovieRepository(db_mock).list(page=1, page_size=20, available=available) == (
        [],
        0,
    )
    sql = compiled(db_mock.scalars.call_args.args[0])
    assert "exists" in sql
    assert ("not (exists" in sql or "not exists" in sql) is (not available)


def test_movie_add_flush(db_mock):
    movie = Movie(title="Filme")
    MovieRepository(db_mock).add(movie)
    db_mock.add.assert_called_once_with(movie)
    db_mock.flush.assert_called_once()
