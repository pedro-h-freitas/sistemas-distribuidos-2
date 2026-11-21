from datetime import UTC, datetime
from unittest.mock import Mock
from uuid import uuid4

import pytest
from sqlalchemy.exc import IntegrityError

from app.domains.movies.enums import MovieCopyStatus
from app.domains.movies.models import MovieCopy
from app.domains.rentals.exceptions import (
    ActiveRentalExistsError,
    DuplicateRentalCopiesError,
    RentalAccessDeniedError,
    RentalAlreadyReturnedError,
    RentalCopyNotFoundError,
    RentalCopyUnavailableError,
    RentalNotFoundError,
)
from app.domains.rentals.models import Rental, RentalItem
from app.domains.rentals.schemas import RentalCreate
from app.domains.rentals.service import RentalService
from app.domains.users.enums import UserRole


@pytest.fixture
def service(db_mock):
    service = RentalService(db_mock)
    service.repo = Mock()
    return service


def rental_for(actor, *, active=True, ids=None):
    return Rental(
        id=uuid4(),
        user_id=actor.id,
        rented_at=datetime.now(UTC),
        returned_at=None if active else datetime.now(UTC),
        items=[RentalItem(id=uuid4(), copy_id=x) for x in (ids or [])],
    )


def test_get_success(service):
    rental = Rental(id=uuid4())
    service.repo.get_by_id.return_value = rental
    assert service.get(rental.id) is rental
    service.repo.get_by_id.assert_called_once_with(rental.id)


def test_get_missing(service):
    service.repo.get_by_id.return_value = None
    with pytest.raises(RentalNotFoundError):
        service.get(uuid4())


@pytest.mark.parametrize(
    "role,owner,allowed",
    [
        (UserRole.CUSTOMER, True, True),
        (UserRole.CUSTOMER, False, False),
        (UserRole.EMPLOYEE, False, True),
    ],
)
def test_actor_authorization(service, user_factory, role, owner, allowed):
    actor = user_factory(role=role)
    rental = Rental(id=uuid4(), user_id=actor.id if owner else uuid4())
    if allowed:
        assert service.get_for_actor(rental, actor) is rental
    else:
        with pytest.raises(RentalAccessDeniedError):
            service.get_for_actor(rental, actor)


def test_create_success_marks_all_copies_rented(service, db_mock, user_factory):
    actor = user_factory()
    ids = [uuid4(), uuid4()]
    copies = [MovieCopy(id=id_, status=MovieCopyStatus.AVAILABLE) for id_ in ids]
    service.repo.get_active_by_user.return_value = None
    service.repo.get_copies_for_update.return_value = copies
    result = service.create(RentalCreate(copy_ids=ids), actor)
    assert result.user_id == actor.id
    assert [i.copy_id for i in result.items] == ids
    assert all(c.status == MovieCopyStatus.RENTED for c in copies)
    service.repo.lock_user.assert_called_once_with(actor.id)
    service.repo.get_active_by_user.assert_called_once_with(actor.id)
    service.repo.get_copies_for_update.assert_called_once_with(ids)
    service.repo.add.assert_called_once_with(result)
    db_mock.commit.assert_called_once()
    db_mock.refresh.assert_called_once_with(result)
    db_mock.rollback.assert_not_called()


def test_create_duplicates_prevent_db_operations(service, db_mock, user_factory):
    copy_id = uuid4()
    with pytest.raises(DuplicateRentalCopiesError):
        service.create(RentalCreate(copy_ids=[copy_id, copy_id]), user_factory())
    service.repo.lock_user.assert_not_called()
    db_mock.commit.assert_not_called()


def test_create_rejects_existing_active_rental(service, db_mock, user_factory):
    service.repo.get_active_by_user.return_value = Rental(id=uuid4())
    with pytest.raises(ActiveRentalExistsError):
        service.create(RentalCreate(copy_ids=[uuid4()]), user_factory())
    db_mock.rollback.assert_called_once()
    db_mock.commit.assert_not_called()
    service.repo.get_copies_for_update.assert_not_called()


def test_create_rejects_missing_copies(service, db_mock, user_factory):
    service.repo.get_active_by_user.return_value = None
    service.repo.get_copies_for_update.return_value = []
    with pytest.raises(RentalCopyNotFoundError):
        service.create(RentalCreate(copy_ids=[uuid4()]), user_factory())
    db_mock.rollback.assert_called_once()
    db_mock.commit.assert_not_called()


@pytest.mark.parametrize(
    "status", [MovieCopyStatus.RENTED, MovieCopyStatus.MAINTENANCE]
)
def test_create_rejects_unavailable_copies(service, db_mock, user_factory, status):
    service.repo.get_active_by_user.return_value = None
    service.repo.get_copies_for_update.return_value = [
        MovieCopy(id=uuid4(), status=status)
    ]
    with pytest.raises(RentalCopyUnavailableError):
        service.create(RentalCreate(copy_ids=[uuid4()]), user_factory())
    db_mock.rollback.assert_called_once()
    db_mock.commit.assert_not_called()


def integrity_error(constraint=None):
    orig = Exception("constraint violated")
    orig.diag = Mock(constraint_name=constraint)
    return IntegrityError("INSERT", {}, orig)


@pytest.mark.parametrize(
    "constraint,expected",
    [
        ("uq_rentals_active_user", ActiveRentalExistsError),
        ("other_constraint", IntegrityError),
        (None, IntegrityError),
    ],
)
def test_create_integrity_error_mapping(
    service, db_mock, user_factory, constraint, expected
):
    service.repo.lock_user.side_effect = integrity_error(constraint)
    with pytest.raises(expected):
        service.create(RentalCreate(copy_ids=[uuid4()]), user_factory())
    db_mock.rollback.assert_called_once()


def test_create_other_exception_rolls_back(service, db_mock, user_factory):
    service.repo.lock_user.side_effect = RuntimeError("failure")
    with pytest.raises(RuntimeError):
        service.create(RentalCreate(copy_ids=[uuid4()]), user_factory())
    db_mock.rollback.assert_called_once()


def test_list_mine_passes_actor_filter(service, user_factory):
    actor = user_factory()
    service.repo.list.return_value = ([], 3)
    page = service.list_mine(actor, page=2, page_size=5)
    assert (page.total, page.page, page.page_size) == (3, 2, 5)
    service.repo.list.assert_called_once_with(user_id=actor.id, page=2, page_size=5)


def test_active_mine(service, user_factory):
    actor = user_factory()
    assert service.active_mine(actor) is service.repo.get_active_by_user.return_value
    service.repo.get_active_by_user.assert_called_once_with(actor.id)


def test_list_all_passes_status(service):
    service.repo.list.return_value = ([], 0)
    page = service.list_all(page=1, page_size=15, status="returned")
    assert page.items == [] and page.total == 0
    service.repo.list.assert_called_once_with(page=1, page_size=15, status="returned")


def test_return_success_releases_copies(service, db_mock, user_factory):
    actor = user_factory()
    ids = [uuid4(), uuid4()]
    rental = rental_for(actor, ids=ids)
    locked = rental_for(actor, ids=ids)
    locked.id = rental.id
    copies = [MovieCopy(id=id_, status=MovieCopyStatus.RENTED) for id_ in ids]
    service.repo.get_for_update.return_value = locked
    service.repo.get_copies_by_ids_for_update.return_value = copies
    result = service.return_rental(rental, actor)
    assert result is locked
    assert locked.returned_at is not None
    assert all(copy.status == MovieCopyStatus.AVAILABLE for copy in copies)
    service.repo.get_for_update.assert_called_once_with(rental.id)
    service.repo.get_copies_by_ids_for_update.assert_called_once_with(ids)
    db_mock.commit.assert_called_once()
    db_mock.refresh.assert_called_once_with(locked)
    db_mock.rollback.assert_not_called()


def test_return_unauthorized_rejected_before_lock(service, db_mock, user_factory):
    actor = user_factory()
    with pytest.raises(RentalAccessDeniedError):
        service.return_rental(Rental(id=uuid4(), user_id=uuid4()), actor)
    service.repo.get_for_update.assert_not_called()
    db_mock.rollback.assert_not_called()


@pytest.mark.parametrize(
    "case,expected",
    [
        ("missing", RentalNotFoundError),
        ("owner_changed", RentalAccessDeniedError),
        ("already_returned", RentalAlreadyReturnedError),
        ("missing_copy", RentalCopyNotFoundError),
        ("copy_unavailable", RentalCopyUnavailableError),
    ],
)
def test_return_invalid_rechecks_locked_state(
    service, db_mock, user_factory, case, expected
):
    actor = user_factory()
    rental = rental_for(actor, ids=[uuid4()])
    locked = rental_for(actor, ids=[rental.items[0].copy_id])
    locked.id = rental.id
    if case == "missing":
        service.repo.get_for_update.return_value = None
    else:
        service.repo.get_for_update.return_value = locked
    if case == "owner_changed":
        locked.user_id = uuid4()
    if case == "already_returned":
        locked.returned_at = datetime.now(UTC)
    if case == "missing_copy":
        service.repo.get_copies_by_ids_for_update.return_value = []
    if case == "copy_unavailable":
        service.repo.get_copies_by_ids_for_update.return_value = [
            MovieCopy(id=rental.items[0].copy_id, status=MovieCopyStatus.MAINTENANCE)
        ]
    with pytest.raises(expected):
        service.return_rental(rental, actor)
    db_mock.rollback.assert_called_once()
    db_mock.commit.assert_not_called()


def test_return_commit_failure_rolls_back(service, db_mock, user_factory):
    actor = user_factory()
    rental = rental_for(actor, ids=[uuid4()])
    service.repo.get_for_update.return_value = rental
    service.repo.get_copies_by_ids_for_update.return_value = [
        MovieCopy(id=rental.items[0].copy_id, status=MovieCopyStatus.RENTED)
    ]
    db_mock.commit.side_effect = RuntimeError("db unavailable")
    with pytest.raises(RuntimeError):
        service.return_rental(rental, actor)
    db_mock.rollback.assert_called_once()
