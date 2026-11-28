import pytest
from pydantic import ValidationError

from app.domains.movies.schemas import MovieCopiesCreate, MovieCreate, MovieUpdate


@pytest.mark.parametrize(
    "payload",
    [
        {"title": ""},
        {"title": "x" * 256},
        {"title": "X", "duration_minutes": 0},
        {"title": "X", "genre": "g" * 101},
    ],
)
def test_movie_create_rejects_invalid_data(payload):
    with pytest.raises(ValidationError):
        MovieCreate.model_validate(payload)


def test_movie_update_rejects_explicit_null_title():
    with pytest.raises(ValidationError, match="título não pode ser nulo"):
        MovieUpdate(title=None)
    assert MovieUpdate(description=None).title is None


@pytest.mark.parametrize("quantity", [0, 101])
def test_copy_quantity_bounds(quantity):
    with pytest.raises(ValidationError):
        MovieCopiesCreate(quantity=quantity)


def test_copy_quantity_defaults_to_one():
    assert MovieCopiesCreate().quantity == 1
