
import pytest
from fastapi.security import HTTPAuthorizationCredentials

from app.domains.auth.dependencies import (
    get_access_token,
    get_auth_service,
    get_current_user,
    require_role,
)
from app.domains.auth.exceptions import (
    InsufficientPermissionsError,
    InvalidTokenError,
)
from app.domains.auth.service import AuthService
from app.domains.users.enums import UserRole


def test_auth_service_dependency(db_mock):
    assert isinstance(get_auth_service(db_mock), AuthService)


@pytest.mark.parametrize(
    "credentials",
    [
        None,
        HTTPAuthorizationCredentials(scheme="Basic", credentials="abc"),
        HTTPAuthorizationCredentials(scheme="Bearer", credentials=""),
    ],
)
def test_bearer_required(credentials):
    with pytest.raises(InvalidTokenError):
        get_access_token(credentials)


def test_access_token_extracted():
    assert (
        get_access_token(
            HTTPAuthorizationCredentials(scheme="Bearer", credentials="abc")
        )
        == "abc"
    )


def test_current_user_delegates(db_mock, user_factory):
    auth = get_auth_service(db_mock)
    auth.current_user = db_mock.current_user

    user = user_factory()
    db_mock.current_user.return_value = user

    assert get_current_user(auth, "token") is user
    db_mock.current_user.assert_called_once_with("token")


@pytest.mark.parametrize(
    "role",
    [UserRole.CUSTOMER, UserRole.EMPLOYEE],
)
def test_require_role_allowed(user_factory, role):
    user = user_factory(role=role)
    dependency = require_role(role)

    assert dependency(user) is user


@pytest.mark.parametrize(
    ("required_role", "user_role"),
    [
        (UserRole.EMPLOYEE, UserRole.CUSTOMER),
        (UserRole.CUSTOMER, UserRole.EMPLOYEE),
    ],
)
def test_require_role_denied(user_factory, required_role, user_role):
    user = user_factory(role=user_role)
    dependency = require_role(required_role)

    with pytest.raises(InsufficientPermissionsError):
        dependency(user)


@pytest.mark.parametrize(
    "role",
    [UserRole.CUSTOMER, UserRole.EMPLOYEE],
)
def test_require_role_multiple_allowed(user_factory, role):
    user = user_factory(role=role)
    dependency = require_role(UserRole.CUSTOMER, UserRole.EMPLOYEE)

    assert dependency(user) is user


@pytest.mark.parametrize(
    "role",
    [UserRole.CUSTOMER, UserRole.EMPLOYEE],
)
def test_require_role_without_roles_denied(user_factory, role):
    user = user_factory(role=role)
    dependency = require_role()

    with pytest.raises(InsufficientPermissionsError):
        dependency(user)
