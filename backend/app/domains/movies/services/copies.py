from uuid import UUID

from sqlalchemy.orm import Session

from app.core.security import utcnow

from ..enums import MovieCopyStatus
from ..exceptions import (
    CopyIsRentedError,
    CopyNotFoundError,
    CopyStatusManagedByRentalsError,
)
from ..models import MovieCopy
from ..repositories import MovieCopyRepository
from ..schemas import MovieCopyUpdate


class MovieCopyService:
    def __init__(self, db: Session):
        self.db = db
        self.copies = MovieCopyRepository(db)

    def get(self, copy_id: UUID) -> MovieCopy:
        copy = self.copies.get(copy_id)
        if copy is None:
            raise CopyNotFoundError()
        return copy

    def update(self, copy: MovieCopy, data: MovieCopyUpdate) -> MovieCopy:
        try:
            if data.status is not None and data.status != copy.status:
                if copy.status == MovieCopyStatus.RENTED:
                    raise CopyIsRentedError()
                if data.status == MovieCopyStatus.RENTED:
                    raise CopyStatusManagedByRentalsError()
                copy.status = data.status
            self.db.commit()
            self.db.refresh(copy)
            return copy
        except Exception:
            self.db.rollback()
            raise

    def disable(self, copy: MovieCopy) -> None:
        try:
            if copy.status == MovieCopyStatus.RENTED:
                raise CopyIsRentedError()
            copy.deleted_at = utcnow()
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise
