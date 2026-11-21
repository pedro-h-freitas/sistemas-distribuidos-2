from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

from app.core.config import get_settings

_password_hasher = PasswordHasher()
ALGORITHM = "HS256"


def utcnow() -> datetime:
    return datetime.now(UTC)


def hash_password(password: str) -> str:
    return _password_hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return _password_hasher.verify(password_hash, password)
    except (InvalidHashError, VerificationError):
        return False


def make_token(
    *, user_id: UUID, session_id: UUID, token_type: str, jti: str | None = None
) -> str:
    if token_type not in {"access", "refresh"}:
        raise ValueError("Tipo de token inválido")
    settings = get_settings()
    now = utcnow()
    lifetime = (
        timedelta(minutes=settings.access_token_minutes)
        if token_type == "access"
        else timedelta(days=settings.refresh_token_days)
    )
    payload = {
        "sub": str(user_id),
        "sid": str(session_id),
        "jti": jti or str(uuid4()),
        "typ": token_type,
        "iat": now,
        "exp": now + lifetime,
        "iss": settings.jwt_issuer,
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=ALGORITHM)


def decode_token(token: str, *, expected_type: str) -> dict:
    settings = get_settings()
    payload = jwt.decode(
        token,
        settings.jwt_secret_key,
        algorithms=[ALGORITHM],
        issuer=settings.jwt_issuer,
        options={"require": ["sub", "sid", "jti", "typ", "iat", "exp", "iss"]},
    )
    if payload.get("typ") != expected_type:
        raise jwt.InvalidTokenError("Tipo de token incorreto")
    return payload
