from unittest.mock import Mock
from uuid import uuid4

import pytest

from app.domains.movies.enums import MovieCopyStatus as Status
from app.domains.movies.exceptions import (
    CopyIsRentedError,
    CopyNotFoundError,
    CopyStatusManagedByRentalsError,
)
from app.domains.movies.models import Movie, MovieCopy
from app.domains.movies.schemas import (
    MovieCopyUpdate,
)
from app.domains.movies.services import MovieCopyService


@pytest.fixture
def copy_service(db_mock):
    return MovieCopyService(db_mock)


@pytest.fixture
def movie():
    return Movie(id=uuid4(), title="Original", genre="Drama")


@pytest.fixture
def copy(movie):
    return MovieCopy(id=uuid4(), movie_id=movie.id, status=Status.AVAILABLE)


def test_copy_get_found_and_missing(copy_service, copy):
    copy_service.copies.get = Mock(return_value=copy)
    assert copy_service.get(copy.id) is copy
    copy_service.copies.get.return_value = None
    with pytest.raises(CopyNotFoundError):
        copy_service.get(copy.id)


@pytest.mark.parametrize("target", [Status.AVAILABLE, Status.MAINTENANCE])
def test_copy_update_allowed(copy_service, copy, target):
    assert copy_service.update(copy, MovieCopyUpdate(status=target)) is copy
    assert copy.status == target
    copy_service.db.commit.assert_called_once()
    copy_service.db.refresh.assert_called_once_with(copy)


def test_copy_update_noop_when_null(copy_service, copy):
    copy_service.update(copy, MovieCopyUpdate(status=None))
    assert copy.status == Status.AVAILABLE
    copy_service.db.commit.assert_called_once()


def test_copy_update_rejects_renting(copy_service, copy):
    with pytest.raises(CopyStatusManagedByRentalsError):
        copy_service.update(copy, MovieCopyUpdate(status=Status.RENTED))
    copy_service.db.rollback.assert_called_once()
    copy_service.db.commit.assert_not_called()


def test_copy_update_rejects_change_from_rented(copy_service, copy):
    copy.status = Status.RENTED
    with pytest.raises(CopyIsRentedError):
        copy_service.update(copy, MovieCopyUpdate(status=Status.MAINTENANCE))
    copy_service.db.rollback.assert_called_once()


def test_copy_update_db_failure(copy_service, copy):
    copy_service.db.commit.side_effect = RuntimeError("failure")
    with pytest.raises(RuntimeError):
        copy_service.update(copy, MovieCopyUpdate(status=Status.MAINTENANCE))
    copy_service.db.rollback.assert_called_once()


def test_copy_disable(copy_service, copy):
    copy_service.disable(copy)
    assert copy.deleted_at is not None
    copy_service.db.commit.assert_called_once()


def test_copy_disable_rented_rejected(copy_service, copy):
    copy.status = Status.RENTED
    with pytest.raises(CopyIsRentedError):
        copy_service.disable(copy)
    assert copy.deleted_at is None
    copy_service.db.rollback.assert_called_once()


def test_copy_disable_db_failure(copy_service, copy):
    copy_service.db.commit.side_effect = RuntimeError("failure")
    with pytest.raises(RuntimeError):
        copy_service.disable(copy)
    copy_service.db.rollback.assert_called_once()
