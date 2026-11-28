from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import utcnow
from app.domains.movies.enums import MovieCopyStatus
from app.domains.users.enums import UserRole
from app.domains.users.models import AppUser

from .exceptions import (
    ActiveRentalExistsError,
    DuplicateRentalCopiesError,
    RentalAccessDeniedError,
    RentalAlreadyReturnedError,
    RentalCopyNotFoundError,
    RentalCopyUnavailableError,
    RentalNotFoundError,
)
from .models import Rental, RentalItem
from .repository import RentalRepository
from .schemas import RentalCreate, RentalPage


class RentalService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = RentalRepository(db)

    @staticmethod
    def ensure_owner_or_employee(rental: Rental, actor: AppUser) -> None:
        if actor.role != UserRole.EMPLOYEE and rental.user_id != actor.id:
            raise RentalAccessDeniedError()

    def get(self, rental_id: UUID) -> Rental:
        rental = self.repo.get_by_id(rental_id)
        if rental is None:
            raise RentalNotFoundError()
        return rental

    def get_for_actor(self, rental: Rental, actor: AppUser) -> Rental:
        self.ensure_owner_or_employee(rental, actor)
        return rental

    def create(self, data: RentalCreate, actor: AppUser) -> Rental:
        copy_ids = data.copy_ids
        if len(copy_ids) != len(set(copy_ids)):
            raise DuplicateRentalCopiesError()

        try:
            # O CurrentUser já foi validado pelo auth; o bloqueio do usuário
            # serializa duas requisições de aluguel simultâneas desse cliente.
            self.repo.lock_user(actor.id)
            if self.repo.get_active_by_user(actor.id) is not None:
                raise ActiveRentalExistsError()

            copies = self.repo.get_copies_for_update(copy_ids)
            if len(copies) != len(copy_ids):
                raise RentalCopyNotFoundError()
            if any(copy.status != MovieCopyStatus.AVAILABLE for copy in copies):
                raise RentalCopyUnavailableError()

            rental = Rental(
                user_id=actor.id,
                items=[RentalItem(copy_id=copy_id) for copy_id in copy_ids],
            )
            self.repo.add(rental)
            for copy in copies:
                copy.status = MovieCopyStatus.RENTED

            self.db.commit()
            # A sessão permanece aberta na dependency; carrega os itens
            # antes da serialização da resposta Pydantic.
            self.db.refresh(rental)
            _ = rental.items
            return rental

        except IntegrityError as exc:
            self.db.rollback()
            # A UNIQUE parcial protege contra dois aluguéis ativos do mesmo cliente.
            # Não mascaramos outros erros de integridade como esse conflito.
            constraint = getattr(
                getattr(exc.orig, "diag", None), "constraint_name", None
            )
            if constraint == "uq_rentals_active_user":
                raise ActiveRentalExistsError() from None
            raise
        except Exception:
            self.db.rollback()
            raise

    def list_mine(self, actor: AppUser, *, page: int, page_size: int) -> RentalPage:
        items, total = self.repo.list(user_id=actor.id, page=page, page_size=page_size)
        return RentalPage(items=items, total=total, page=page, page_size=page_size)

    def active_mine(self, actor: AppUser) -> Rental | None:
        return self.repo.get_active_by_user(actor.id)

    def list_all(
        self, *, page: int, page_size: int, status: str | None = None
    ) -> RentalPage:
        items, total = self.repo.list(page=page, page_size=page_size, status=status)
        return RentalPage(items=items, total=total, page=page, page_size=page_size)

    def return_rental(self, rental: Rental, actor: AppUser) -> Rental:
        self.ensure_owner_or_employee(rental, actor)
        try:
            # Revalida dentro da transação; o objeto da dependency pode
            # ter mudado entre o GET e a obtenção do lock.
            locked = self.repo.get_for_update(rental.id)
            if locked is None:
                raise RentalNotFoundError()
            self.ensure_owner_or_employee(locked, actor)
            if locked.returned_at is not None:
                raise RentalAlreadyReturnedError()

            # Carrega itens e bloqueia todas as cópias antes de atualizá-las.
            copy_ids = [item.copy_id for item in locked.items]
            copies = self.repo.get_copies_by_ids_for_update(copy_ids)
            if len(copies) != len(copy_ids):
                raise RentalCopyNotFoundError()
            if any(copy.status != MovieCopyStatus.RENTED for copy in copies):
                raise RentalCopyUnavailableError()

            locked.returned_at = utcnow()
            for copy in copies:
                copy.status = MovieCopyStatus.AVAILABLE
            self.db.commit()
            self.db.refresh(locked)
            _ = locked.items
            return locked
        except Exception:
            self.db.rollback()
            raise
