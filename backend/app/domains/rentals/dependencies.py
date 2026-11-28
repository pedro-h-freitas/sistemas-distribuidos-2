from typing import Annotated
from uuid import UUID

from fastapi import Depends

from app.core.database import SessionDep
from app.domains.auth.dependencies import CurrentUser

from .models import Rental
from .service import RentalService


def get_rental_service(db: SessionDep) -> RentalService:
    return RentalService(db)


RentalServiceDep = Annotated[RentalService, Depends(get_rental_service)]


def get_rental(rental_id: UUID, service: RentalServiceDep) -> Rental:
    return service.get(rental_id)


RentalDep = Annotated[Rental, Depends(get_rental)]


def get_authorized_rental(
    rental: RentalDep,
    user: CurrentUser,
    service: RentalServiceDep,
) -> Rental:
    return service.get_for_actor(rental, user)


AuthorizedRentalDep = Annotated[
    Rental,
    Depends(get_authorized_rental),
]
