from sqlalchemy.orm import Session

from .models import AuthSession


class AuthRepository:
    def __init__(self, db: Session):
        self.db = db

    def add(self, session: AuthSession) -> AuthSession:
        self.db.add(session)
        self.db.flush()
        return session

    def get(self, session_id: str, *, lock: bool = False) -> AuthSession | None:
        if not lock:
            return self.db.get(AuthSession, session_id)
        from sqlalchemy import select

        return self.db.scalar(
            select(AuthSession).where(AuthSession.id == session_id).with_for_update()
        )
