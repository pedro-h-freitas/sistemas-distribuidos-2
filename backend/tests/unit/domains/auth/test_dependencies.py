import pytest
from fastapi.security import HTTPAuthorizationCredentials

from app.domains.auth.dependencies import (
    get_access_token,
    get_auth_service,
    get_current_user,
    require_employee,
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


def test_employee_only(user_factory):
    employee = user_factory(role=UserRole.EMPLOYEE)
    assert require_employee(employee) is employee
    with pytest.raises(InsufficientPermissionsError):
        require_employee(user_factory())
