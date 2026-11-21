from uuid import uuid4

import pytest

from app.domains.rentals.models import Rental
from app.domains.rentals.repository import RentalRepository


def sql(stmt):
    return str(stmt.compile(compile_kwargs={"literal_binds": True})).lower()


def test_add(db_mock):
    rental = Rental(id=uuid4())
    RentalRepository(db_mock).add(rental)
    db_mock.add.assert_called_once_with(rental)


def test_get_by_id_eager_loads_items(db_mock):
    rental_id = uuid4()
    rental = Rental(id=rental_id)
    db_mock.scalar.return_value = rental
    assert RentalRepository(db_mock).get_by_id(rental_id) is rental
    stmt = db_mock.scalar.call_args.args[0]
    assert rental_id.hex in sql(stmt)
    assert stmt._with_options


def test_get_for_update_uses_lock_and_refresh(db_mock):
    rental_id = uuid4()
    RentalRepository(db_mock).get_for_update(rental_id)
    stmt = db_mock.scalar.call_args.args[0]
    assert stmt._for_update_arg is not None
    assert stmt.get_execution_options()["populate_existing"] is True
    assert rental_id.hex in sql(stmt)


def test_get_active_by_user_filters_returned_null(db_mock):
    user_id = uuid4()
    RentalRepository(db_mock).get_active_by_user(user_id)
    stmt = db_mock.scalar.call_args.args[0]
    assert user_id.hex in sql(stmt)
    assert "returned_at is null" in sql(stmt)
    assert stmt._with_options


def test_lock_user(db_mock):
    user_id = uuid4()
    RentalRepository(db_mock).lock_user(user_id)
    stmt = db_mock.scalar.call_args.args[0]
    assert user_id.hex in sql(stmt)
    assert stmt._for_update_arg is not None


def test_get_copies_for_update_filters_soft_deletes_and_orders(db_mock):
    copy_ids = [uuid4(), uuid4()]
    copies = [object(), object()]
    db_mock.scalars.return_value.all.return_value = copies
    assert RentalRepository(db_mock).get_copies_for_update(copy_ids) == copies
    stmt = db_mock.scalars.call_args.args[0]
    query = sql(stmt)
    assert "join movies" in query
    assert "movie_copies.deleted_at is null" in query
    assert "movies.deleted_at is null" in query
    assert "order by movie_copies.id" in query
    assert stmt._for_update_arg is not None
    assert stmt.get_execution_options()["populate_existing"] is True


def test_return_copies_lookup_does_not_filter_soft_deleted(db_mock):
    RentalRepository(db_mock).get_copies_by_ids_for_update([uuid4()])
    stmt = db_mock.scalars.call_args.args[0]
    assert "where movie_copies.id in" in sql(stmt)
    assert "movie_copies.deleted_at is null" not in sql(stmt)
    assert stmt._for_update_arg is not None
    assert "order by movie_copies.id" in sql(stmt)


@pytest.mark.parametrize(
    "status,condition",
    [
        ("active", "returned_at is null"),
        ("returned", "returned_at is not null"),
        (None, None),
    ],
)
def test_list_pagination_filters_and_total(db_mock, status, condition):
    rental = Rental(id=uuid4())
    db_mock.scalar.return_value = 4
    db_mock.scalars.return_value.all.return_value = [rental]
    user_id = uuid4()
    result = RentalRepository(db_mock).list(
        page=2, page_size=3, user_id=user_id, status=status
    )
    assert result == ([rental], 4)
    query = sql(db_mock.scalars.call_args.args[0])
    count_query = sql(db_mock.scalar.call_args.args[0])
    assert user_id.hex in query and user_id.hex in count_query
    assert "limit 3" in query and "offset 3" in query
    assert "order by rentals.rented_at desc, rentals.id desc" in query
    assert db_mock.scalars.call_args.args[0]._with_options
    if condition:
        assert condition in query and condition in count_query


def test_list_defaults_count_to_zero(db_mock):
    db_mock.scalar.return_value = None
    db_mock.scalars.return_value.all.return_value = []
    assert RentalRepository(db_mock).list(page=1, page_size=20) == ([], 0)
