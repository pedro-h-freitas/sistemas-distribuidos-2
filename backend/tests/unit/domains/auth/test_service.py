from datetime import UTC, datetime, timedelta
from unittest.mock import patch
from uuid import uuid4

import pytest

from app.domains.auth.exceptions import InvalidCredentialsError, InvalidTokenError
from app.domains.auth.models import AuthSession
from app.domains.auth.service import AuthService, decode_session_token, jti_hash


@pytest.fixture
def service(db_mock):
    return AuthService(db_mock)


def test_jti_hash_is_deterministic_and_not_plaintext():
    assert jti_hash("abc") == jti_hash("abc")
    assert len(jti_hash("abc")) == 64
    assert jti_hash("abc") != "abc"


def test_decode_session_token_invalid():
    with pytest.raises(InvalidTokenError):
        decode_session_token("broken", "access")


def test_login_rejects_unknown_user(service):
    service.users.get_by_email = lambda _: None
    with pytest.raises(InvalidCredentialsError):
        service.login("unknown@example.com", "secret")


def test_login_rejects_deleted_user(service, user_factory):
    service.users.get_by_email = lambda _: user_factory(deleted=True)
    with pytest.raises(InvalidCredentialsError):
        service.login("test@example.com", "secret")


def test_login_rejects_wrong_password(service, user_factory):
    service.users.get_by_email = lambda _: user_factory()
    with patch("app.domains.auth.service.verify_password", return_value=False):
        with pytest.raises(InvalidCredentialsError):
            service.login("test@example.com", "wrong")


def test_login_creates_session_and_tokens(service, user_factory):
    user = user_factory()
    service.users.get_by_email = lambda _: user
    with patch("app.domains.auth.service.verify_password", return_value=True):
        pair = service.login("TEST@EXAMPLE.COM", "secret")
    assert pair.access_token and pair.refresh_token
    service.db.commit.assert_called_once()
    assert service.sessions.db.add.call_count == 1
    assert service.users.get_by_email("test@example.com") is user


def test_login_rolls_back_on_failure(service, user_factory):
    service.users.get_by_email = lambda _: user_factory()
    service.db.commit.side_effect = RuntimeError("database error")
    with patch("app.domains.auth.service.verify_password", return_value=True):
        with pytest.raises(RuntimeError):
            service.login("test@example.com", "secret")
    service.db.rollback.assert_called_once()


def session_for(user, *, expires=None, revoked=None, jti="original"):
    return AuthSession(
        id=uuid4(),
        user_id=user.id,
        refresh_jti_hash=jti_hash(jti),
        expires_at=expires or datetime.now(UTC) + timedelta(days=1),
        revoked_at=revoked,
    )


def test_refresh_rotates_jti(service, user_factory):
    user = user_factory()
    session = session_for(user)
    service.users.get_by_id = lambda _: user
    service.sessions.get = lambda *_args, **_kwargs: session
    payload = {"sub": str(user.id), "sid": str(session.id), "jti": "original"}
    with patch(
        "app.domains.auth.service.decode_session_token",
        return_value=(payload, user.id, session.id),
    ):
        result = service.refresh("refresh-token")
    assert result.refresh_token and result.access_token
    assert session.refresh_jti_hash != jti_hash("original")
    service.db.commit.assert_called_once()


@pytest.mark.parametrize("reason", ["missing", "revoked", "expired", "deleted"])
def test_refresh_rejects_invalid_session(service, user_factory, reason):
    user = user_factory(deleted=reason == "deleted")
    session = session_for(user)
    if reason == "revoked":
        session.revoked_at = datetime.now(UTC)
    if reason == "expired":
        session.expires_at = datetime.now(UTC) - timedelta(seconds=1)
    service.users.get_by_id = lambda _: user
    service.sessions.get = lambda *_args, **_kwargs: (
        None if reason == "missing" else session
    )
    payload = {"sub": str(user.id), "sid": str(session.id), "jti": "original"}
    with patch(
        "app.domains.auth.service.decode_session_token",
        return_value=(payload, user.id, session.id),
    ):
        with pytest.raises(InvalidTokenError):
            service.refresh("token")
    service.db.rollback.assert_called_once()


def test_reused_refresh_token_revokes_session(service, user_factory):
    user = user_factory()
    session = session_for(user)
    service.users.get_by_id = lambda _: user
    service.sessions.get = lambda *_args, **_kwargs: session
    payload = {"jti": "old-token"}
    with patch(
        "app.domains.auth.service.decode_session_token",
        return_value=(payload, user.id, session.id),
    ):
        with pytest.raises(InvalidTokenError):
            service.refresh("token")
    assert session.revoked_at is not None
    service.db.commit.assert_called_once()


def test_current_user_valid_and_revoked(service, user_factory):
    user = user_factory()
    session = session_for(user)
    service.sessions.get = lambda *_args, **_kwargs: session
    service.users.get_by_id = lambda _: user
    with patch(
        "app.domains.auth.service.decode_session_token",
        return_value=({}, user.id, session.id),
    ):
        assert service.current_user("token") is user
        session.revoked_at = datetime.now(UTC)
        with pytest.raises(InvalidTokenError):
            service.current_user("token")


def test_logout_revokes_session(service, user_factory):
    user = user_factory()
    session = session_for(user)
    service.sessions.get = lambda *_args, **_kwargs: session
    with patch(
        "app.domains.auth.service.decode_session_token",
        return_value=({}, user.id, session.id),
    ):
        service.logout("token")
    assert session.revoked_at is not None
    service.db.commit.assert_called_once()


def test_logout_rejects_unknown_session(service, user_factory):
    user = user_factory()
    service.sessions.get = lambda *_args, **_kwargs: None
    with patch(
        "app.domains.auth.service.decode_session_token",
        return_value=({}, user.id, uuid4()),
    ):
        with pytest.raises(InvalidTokenError):
            service.logout("token")
    service.db.rollback.assert_called_once()
