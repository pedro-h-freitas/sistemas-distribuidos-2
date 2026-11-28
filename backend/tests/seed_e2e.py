"""Bootstrap the employee for the disposable E2E database only."""

from app.core.config import settings
from app.core.database import SessionLocal
from app.domains.users.enums import UserRole
from app.domains.users.schemas import UserCreate
from app.domains.users.service import UserService
from app.main import app  # noqa: F401 -- registers all ORM models


def main():
    if settings.postgres_db != "locadora_e2e" or settings.jwt_issuer != "locadora-e2e":
        raise RuntimeError("E2E seed requires the isolated test database")
    with SessionLocal() as db:
        service = UserService(db)
        email = "employee-e2e@example.com"
        existing = service.repo.get_by_email(email)
        if existing is None:
            service.create(
                UserCreate(
                    name="Funcionário E2E", email=email, password="E2eOnlyPassword123!"
                ),
                role=UserRole.EMPLOYEE,
            )
        elif existing.role != UserRole.EMPLOYEE or existing.deleted_at is not None:
            raise RuntimeError("Invalid E2E employee")


if __name__ == "__main__":
    main()
