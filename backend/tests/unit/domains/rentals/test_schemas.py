from datetime import UTC, datetime
from uuid import uuid4

import pytest
from pydantic import ValidationError

from app.domains.movies.models import Movie, MovieCopy
from app.domains.rentals.models import Rental, RentalItem
from app.domains.rentals.schemas import RentalCreate, RentalPage, RentalRead


def test_rental_create_accepts_multiple_uuid():
    ids = [uuid4(), uuid4()]
    assert RentalCreate(copy_ids=[str(x) for x in ids]).copy_ids == ids


@pytest.mark.parametrize("ids", [[], ["not-a-uuid"]])
def test_rental_create_rejects_empty_or_invalid(ids):
    with pytest.raises(ValidationError):
        RentalCreate(copy_ids=ids)


def test_rental_create_does_not_reject_duplicates_in_schema():
    copy_id = uuid4()
    assert len(RentalCreate(copy_ids=[copy_id, copy_id]).copy_ids) == 2


def test_read_schema_from_orm_and_page():
    rental_id, user_id, copy_id = uuid4(), uuid4(), uuid4()
    rental = Rental(
        id=rental_id,
        user_id=user_id,
        rented_at=datetime.now(UTC),
        items=[
            RentalItem(
                id=uuid4(),
                rental_id=rental_id,
                copy_id=copy_id,
                copy=MovieCopy(id=copy_id, movie=Movie(title="Filme teste")),
            )
        ],
    )
    read = RentalRead.model_validate(rental)
    assert read.id == rental_id
    assert read.items[0].copy_id == copy_id
    assert read.items[0].movie_title == "Filme teste"
    assert read.model_dump(by_alias=True)["items"][0]["movieTitle"] == "Filme teste"
    assert read.returned_at is None
    page = RentalPage(items=[read], total=1, page=1, page_size=20)
    assert page.total == len(page.items) == 1


def test_rental_active_property():
    rental = Rental(returned_at=None)
    assert rental.is_active
    rental.returned_at = datetime.now(UTC)
    assert not rental.is_active
