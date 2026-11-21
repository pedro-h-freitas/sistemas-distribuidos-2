from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .models import AppUser


class UserRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, user_id: UUID) -> AppUser | None:
        return self.db.get(AppUser, user_id)

    def get_by_email(self, email: str) -> AppUser | None:
        return self.db.scalar(select(AppUser).where(AppUser.email == email.lower()))

    def add(self, user: AppUser) -> AppUser:
        self.db.add(user)
        self.db.flush()
        return user

    def list(self, *, page: int, page_size: int) -> tuple[list[AppUser], int]:
        base = select(AppUser).where(AppUser.deleted_at.is_(None))
        total = (
            self.db.scalar(
                select(func.count())
                .select_from(AppUser)
                .where(AppUser.deleted_at.is_(None))
            )
            or 0
        )
        items = list(
            self.db.scalars(
                base.order_by(AppUser.id)
                .offset((page - 1) * page_size)
                .limit(page_size)
            )
        )
        return items, total
