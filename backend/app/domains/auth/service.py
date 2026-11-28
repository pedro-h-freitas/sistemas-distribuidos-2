import hashlib
from datetime import UTC, timedelta
from uuid import UUID, uuid4

import jwt
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import decode_token, make_token, utcnow, verify_password
from app.domains.users.models import AppUser
from app.domains.users.repository import UserRepository

from .exceptions import InvalidCredentialsError, InvalidTokenError
from .models import AuthSession
from .repository import AuthRepository
from .schemas import TokenPair


def jti_hash(jti: str) -> str:
    return hashlib.sha256(jti.encode()).hexdigest()


def decode_session_token(
    token: str,
    expected_type: str,
) -> tuple[dict, UUID, UUID]:
    try:
        payload = decode_token(token, expected_type=expected_type)

        user_id = UUID(str(payload["sub"]))
        session_id = UUID(str(payload["sid"]))

        if expected_type == "refresh":
            jti = payload["jti"]
            if not isinstance(jti, str) or not jti:
                raise InvalidTokenError()

        return payload, user_id, session_id

    except (jwt.PyJWTError, KeyError, ValueError, TypeError):
        raise InvalidTokenError() from None


class AuthService:
    def __init__(self, db: Session):
        self.db = db
        self.users = UserRepository(db)
        self.sessions = AuthRepository(db)

    def login(self, email: str, password: str) -> TokenPair:
        user = self.users.get_by_email(email.lower())

        if (
            user is None
            or user.deleted_at is not None
            or not verify_password(password, user.password_hash)
        ):
            raise InvalidCredentialsError()

        sid = uuid4()
        refresh_jti = str(uuid4())

        session = AuthSession(
            id=sid,
            user_id=user.id,
            refresh_jti_hash=jti_hash(refresh_jti),
            expires_at=utcnow() + timedelta(days=settings.refresh_token_days),
        )

        try:
            self.sessions.add(session)
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise

        return TokenPair(
            access_token=make_token(
                user_id=user.id,
                session_id=str(sid),
                token_type="access",
            ),
            refresh_token=make_token(
                user_id=user.id,
                session_id=str(sid),
                token_type="refresh",
                jti=refresh_jti,
            ),
        )

    def refresh(self, token: str) -> TokenPair:
        payload, user_id, session_id = decode_session_token(
            token,
            expected_type="refresh",
        )

        try:
            session = self.sessions.get(session_id, lock=True)
            user = self.users.get_by_id(user_id)
            now = utcnow()

            if (
                session is None
                or session.user_id != user_id
                or session.revoked_at is not None
                or session.expires_at.replace(tzinfo=UTC) <= now
                or user is None
                or user.deleted_at is not None
            ):
                raise InvalidTokenError()

            if session.refresh_jti_hash != jti_hash(payload["jti"]):
                # Reutilização de refresh token: revoga a sessão.
                session.revoked_at = now
                self.db.commit()
                raise InvalidTokenError()

            new_jti = str(uuid4())
            session.refresh_jti_hash = jti_hash(new_jti)
            session.expires_at = now + timedelta(days=settings.refresh_token_days)

            self.db.commit()

            return TokenPair(
                access_token=make_token(
                    user_id=user_id,
                    session_id=str(session.id),
                    token_type="access",
                ),
                refresh_token=make_token(
                    user_id=user_id,
                    session_id=str(session.id),
                    token_type="refresh",
                    jti=new_jti,
                ),
            )

        except Exception:
            self.db.rollback()
            raise

    def current_user(self, access_token: str) -> AppUser:
        _, user_id, session_id = decode_session_token(
            access_token,
            expected_type="access",
        )

        session = self.sessions.get(session_id)
        user = self.users.get_by_id(user_id)

        if (
            session is None
            or session.user_id != user_id
            or session.revoked_at is not None
            or session.expires_at.replace(tzinfo=UTC) <= utcnow()
            or user is None
            or user.deleted_at is not None
        ):
            raise InvalidTokenError()

        return user

    def logout(self, access_token: str) -> None:
        _, user_id, session_id = decode_session_token(
            access_token,
            expected_type="access",
        )

        try:
            session = self.sessions.get(session_id, lock=True)

            if (
                session is None
                or session.user_id != user_id
                or session.revoked_at is not None
            ):
                raise InvalidTokenError()

            session.revoked_at = utcnow()
            self.db.commit()

        except Exception:
            self.db.rollback()
            raise
