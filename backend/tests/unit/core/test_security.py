from uuid import uuid4

import jwt
import pytest

from app.core.security import (
    decode_token,
    hash_password,
    make_token,
    utcnow,
    verify_password,
)


def test_password_hash_and_verify():
    hashed = hash_password("MyPassword123")
    assert hashed != "MyPassword123"
    assert verify_password("MyPassword123", hashed)
    assert not verify_password("wrong", hashed)
    assert not verify_password("any", "not-a-valid-argon2-hash")


def test_token_round_trip():
    uid, sid = uuid4(), uuid4()
    token = make_token(user_id=uid, session_id=sid, token_type="access")
    payload = decode_token(token, expected_type="access")
    assert payload["sub"] == str(uid)
    assert payload["sid"] == str(sid)
    assert payload["typ"] == "access"
    assert payload["jti"]


def test_refresh_token_preserves_jti():
    token = make_token(
        user_id=uuid4(), session_id=uuid4(), token_type="refresh", jti="custom-jti"
    )
    assert decode_token(token, expected_type="refresh")["jti"] == "custom-jti"


def test_wrong_token_type_rejected():
    token = make_token(user_id=uuid4(), session_id=uuid4(), token_type="refresh")
    with pytest.raises(jwt.InvalidTokenError):
        decode_token(token, expected_type="access")


def test_invalid_token_type_on_creation():
    with pytest.raises(ValueError):
        make_token(user_id=uuid4(), session_id=uuid4(), token_type="other")


def test_invalid_token_is_rejected():
    with pytest.raises(jwt.PyJWTError):
        decode_token("invalid.token", expected_type="access")


def test_utcnow_has_timezone():
    assert utcnow().utcoffset().total_seconds() == 0
