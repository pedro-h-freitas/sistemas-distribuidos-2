from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.security import hash_password, utcnow
from app.domains.auth.models import AuthSession

from .enums import UserRole
from .exceptions import UserAlreadyExistsError, UserNotFoundError
from .models import AppUser
from .repository import UserRepository
from .schemas import UserCreate, UserUpdate


class UserService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = UserRepository(db)

    def create(
        self,
        data: UserCreate,
        *,
        role: UserRole = UserRole.CUSTOMER,
    ) -> AppUser:
        email = str(data.email).lower()

        if self.repo.get_by_email(email):
            raise UserAlreadyExistsError()

        user = AppUser(
            name=data.name,
            email=email,
            password_hash=hash_password(data.password),
            role=role,
        )

        try:
            self.repo.add(user)
            self.db.commit()
            return user

        except IntegrityError:
            self.db.rollback()
            raise UserAlreadyExistsError() from None

        except Exception:
            self.db.rollback()
            raise

    def get(self, user_id: UUID) -> AppUser:
        user = self.repo.get_by_id(user_id)

        if user is None or user.deleted_at is not None:
            raise UserNotFoundError()

        return user

    def list(
        self,
        *,
        page: int,
        page_size: int,
    ):
        return self.repo.list(
            page=page,
            page_size=page_size,
        )

    def update(
        self,
        user_id: UUID,
        data: UserUpdate,
    ) -> AppUser:
        user = self.get(user_id)

        changed = data.model_dump(
            exclude_unset=True,
            exclude_none=True,
        )

        if "email" in changed:
            changed["email"] = str(changed["email"]).lower()

            existing = self.repo.get_by_email(changed["email"])

            if existing is not None and existing.id != user.id:
                raise UserAlreadyExistsError()

        for key, value in changed.items():
            setattr(user, key, value)

        try:
            self.db.commit()
            return user

        except IntegrityError:
            self.db.rollback()
            raise UserAlreadyExistsError() from None

        except Exception:
            self.db.rollback()
            raise

    def disable(self, user_id: UUID) -> None:
        user = self.get(user_id)

        try:
            now = utcnow()

            user.deleted_at = now

            # Revoga todas as sessões ativas do usuário.
            self.db.query(AuthSession).filter(
                AuthSession.user_id == user.id,
                AuthSession.revoked_at.is_(None),
            ).update(
                {AuthSession.revoked_at: now},
                synchronize_session=False,
            )

            self.db.commit()

        except Exception:
            self.db.rollback()
            raise


def main():
    from app.domains.auth.models import AuthSession  # noqa: F401
    from app.domains.movies.models import Movie, MovieCopy  # noqa: F401
    from app.domains.rentals.models import Rental, RentalItem  # noqa: F401

    with SessionLocal() as db:
        service = UserService(db)

        customer = UserCreate(
            name="Usuario costumer teste",
            email="costumer@mail.com",
            password="Senha1234.",
        )
        service.create(customer)

        employee = UserCreate(
            name="Usuario employee teste",
            email="employee@mail.com",
            password="Senha1234.",
        )
        service.create(employee, role=UserRole.EMPLOYEE)


if __name__ == "__main__":
    main()
