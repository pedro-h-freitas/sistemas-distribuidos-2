from uuid import uuid4

import pytest

from app.domains.movies.enums import MovieCopyStatus
from app.domains.movies.models import MovieCopy
from app.domains.movies.repositories import MovieCopyRepository


def compiled(statement):
    return str(statement.compile(compile_kwargs={"literal_binds": True})).lower()


def test_copy_get_filters_parent_and_soft_deleted(db_mock):
    MovieCopyRepository(db_mock).get(uuid4())
    sql = compiled(db_mock.scalar.call_args.args[0])
    assert "join movies" in sql
    assert "movie_copies.deleted_at is null" in sql
    assert "movies.deleted_at is null" in sql


def test_copy_get_lock(db_mock):
    MovieCopyRepository(db_mock).get(uuid4(), lock=True)
    assert db_mock.scalar.call_args.args[0]._for_update_arg is not None


def test_copy_list_by_movie(db_mock):
    movie_id = uuid4()
    copies = [MovieCopy(id=uuid4(), movie_id=movie_id)]
    db_mock.scalars.return_value.all.return_value = copies
    assert MovieCopyRepository(db_mock).list_by_movie(movie_id) == copies
    sql = compiled(db_mock.scalars.call_args.args[0])
    assert movie_id.hex in sql and "deleted_at is null" in sql
    assert "order by" in sql


@pytest.mark.parametrize("exists", [True, False])
def test_has_rented_copies(db_mock, exists):
    db_mock.scalar.return_value = exists
    assert MovieCopyRepository(db_mock).has_rented_copies(uuid4()) is exists
    sql = compiled(db_mock.scalar.call_args.args[0])
    assert "exists" in sql and "rented" in sql and "deleted_at is null" in sql


def test_copy_add_all_flush(db_mock):
    copies = [MovieCopy(movie_id=uuid4(), status=MovieCopyStatus.AVAILABLE)]
    MovieCopyRepository(db_mock).add_all(copies)
    db_mock.add_all.assert_called_once_with(copies)
    db_mock.flush.assert_called_once()
