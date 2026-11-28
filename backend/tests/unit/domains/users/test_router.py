from unittest.mock import MagicMock
from uuid import uuid4

from app.domains.users.enums import UserRole
from app.domains.users.router import (
    create_employee,
    delete_user,
    get_me,
    get_user,
    list_users,
    update_me,
    update_user,
)
from app.domains.users.schemas import UserCreate, UserUpdate


def test_get_me_returns_user(user_factory):
    user = user_factory()
    assert get_me(user) is user


def test_update_me_uses_current_user_id(user_factory):
    user = user_factory()
    service = MagicMock()
    data = UserUpdate(name="Alterado")
    update_me(data, user, service)
    service.update.assert_called_once_with(user.id, data)


def test_list_users_forwards_pagination():
    service = MagicMock()
    service.list.return_value = ([], 0)
    result = list_users(None, service, page=2, page_size=10)
    assert result.page == 2
    service.list.assert_called_once_with(page=2, page_size=10)


def test_create_employee_sets_role():
    service = MagicMock()
    data = UserCreate(
        name="Funcionário", email="employee@example.com", password="pass12345"
    )
    create_employee(data, None, service)
    service.create.assert_called_once_with(data, role=UserRole.EMPLOYEE)


def test_get_update_delete_delegate():
    service = MagicMock()
    user_id = uuid4()
    data = UserUpdate(name="Novo Nome")
    get_user(user_id, None, service)
    update_user(user_id, data, None, service)
    response = delete_user(user_id, None, service)
    service.get.assert_called_once_with(user_id)
    service.update.assert_called_once_with(user_id, data)
    service.disable.assert_called_once_with(user_id)
    assert response.status_code == 204
