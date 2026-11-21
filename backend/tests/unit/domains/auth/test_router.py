from unittest.mock import MagicMock

from app.domains.auth.router import login, logout, refresh, register
from app.domains.auth.schemas import LoginRequest, RefreshRequest
from app.domains.users.schemas import UserCreate


def test_register_routes_to_users_service():
    users = MagicMock()
    data = UserCreate(name="Teste", email="test@example.com", password="pass12345")
    register(data, users)
    users.create.assert_called_once_with(data)


def test_login_routes_to_auth_service():
    auth = MagicMock()
    login(LoginRequest(email="test@example.com", password="pw"), auth)
    auth.login.assert_called_once_with("test@example.com", "pw")


def test_refresh_routes_to_auth_service():
    auth = MagicMock()
    refresh(RefreshRequest(refresh_token="refresh"), auth)
    auth.refresh.assert_called_once_with("refresh")


def test_logout_calls_service():
    auth = MagicMock()
    assert logout(auth, "access").detail == "Sessão encerrada"
    auth.logout.assert_called_once_with("access")
