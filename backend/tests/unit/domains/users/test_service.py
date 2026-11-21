from unittest.mock import patch

import pytest
from sqlalchemy.exc import IntegrityError

from app.domains.users.enums import UserRole
from app.domains.users.exceptions import UserAlreadyExistsError, UserNotFoundError
from app.domains.users.schemas import UserCreate, UserUpdate
from app.domains.users.service import UserService


@pytest.fixture
def service(db_mock):
    return UserService(db_mock)


@pytest.fixture
def create_data():
    return UserCreate(
        name="Novo Usuário", email="NEW@EXAMPLE.COM", password="secret123"
    )


def test_create_normalizes_email_and_hashes_password(service, create_data):
    service.repo.get_by_email = lambda _: None
    with patch("app.domains.users.service.hash_password", return_value="hashed"):
        result = service.create(create_data)
    assert result.email == "new@example.com"
    assert result.password_hash == "hashed"
    assert result.role == UserRole.CUSTOMER
    service.db.commit.assert_called_once()


def test_create_duplicate(service, create_data, user_factory):
    service.repo.get_by_email = lambda _: user_factory()
    with pytest.raises(UserAlreadyExistsError):
        service.create(create_data)
    service.db.commit.assert_not_called()


def test_create_integrity_error_rolls_back(service, create_data):
    service.repo.get_by_email = lambda _: None
    service.repo.add = lambda _: (_ for _ in ()).throw(
        IntegrityError("insert", {}, Exception())
    )
    with pytest.raises(UserAlreadyExistsError):
        service.create(create_data)
    service.db.rollback.assert_called_once()


def test_get_rejects_missing_or_deleted(service, user_factory):
    service.repo.get_by_id = lambda _: None
    with pytest.raises(UserNotFoundError):
        service.get(user_factory().id)
    service.repo.get_by_id = lambda _: user_factory(deleted=True)
    with pytest.raises(UserNotFoundError):
        service.get(user_factory().id)


def test_update_normalizes_and_commits(service, user_factory):
    user = user_factory()
    service.repo.get_by_id = lambda _: user
    service.repo.get_by_email = lambda _: None
    result = service.update(
        user.id, UserUpdate(name="  Nome Atualizado  ", email="NEW@EXAMPLE.COM")
    )
    assert result is user
    assert user.name == "Nome Atualizado"
    assert user.email == "new@example.com"
    service.db.commit.assert_called_once()


def test_update_duplicate_email(service, user_factory):
    user = user_factory()
    other = user_factory(email="taken@example.com")
    service.repo.get_by_id = lambda _: user
    service.repo.get_by_email = lambda _: other
    with pytest.raises(UserAlreadyExistsError):
        service.update(user.id, UserUpdate(email="taken@example.com"))


def test_update_same_email_is_allowed(service, user_factory):
    user = user_factory()
    service.repo.get_by_id = lambda _: user
    service.repo.get_by_email = lambda _: user
    service.update(user.id, UserUpdate(email=user.email))
    service.db.commit.assert_called_once()


def test_disable_revokes_sessions(service, user_factory):
    user = user_factory()
    service.repo.get_by_id = lambda _: user
    service.disable(user.id)
    assert user.deleted_at is not None
    service.db.query.return_value.filter.return_value.update.assert_called_once()
    service.db.commit.assert_called_once()


def test_disable_rolls_back_on_error(service, user_factory):
    user = user_factory()
    service.repo.get_by_id = lambda _: user
    service.db.commit.side_effect = RuntimeError("db failure")
    with pytest.raises(RuntimeError):
        service.disable(user.id)
    service.db.rollback.assert_called_once()


def test_list_delegates(service):
    service.repo.list = lambda **kwargs: (["item"], 1)
    assert service.list(page=1, page_size=10) == (["item"], 1)
