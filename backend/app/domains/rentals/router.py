from typing import Literal

from fastapi import APIRouter, Query, status

from app.domains.auth.dependencies import CurrentUser, Customer, Employee

from .dependencies import AuthorizedRentalDep, RentalServiceDep
from .schemas import RentalCreate, RentalPage, RentalRead

router = APIRouter(prefix="/rentals", tags=["rentals"])


@router.post("/", response_model=RentalRead, status_code=status.HTTP_201_CREATED)
def create_rental(data: RentalCreate, customer: Customer, service: RentalServiceDep):
    return service.create(data, customer)


@router.get("/me", response_model=RentalPage)
def list_my_rentals(
    customer: Customer,
    service: RentalServiceDep,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    return service.list_mine(customer, page=page, page_size=page_size)


@router.get("/me/active", response_model=RentalRead | None)
def get_my_active_rentals(customer: Customer, service: RentalServiceDep):
    return service.active_mine(customer)


@router.get("/", response_model=RentalPage)
def list_rentals(
    _: Employee,
    service: RentalServiceDep,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    rental_status: Literal["active", "returned"] | None = Query(None, alias="status"),
):
    return service.list_all(page=page, page_size=page_size, status=rental_status)


@router.get("/{rental_id}", response_model=RentalRead)
def get_rental(rental: AuthorizedRentalDep):
    return rental


@router.post("/{rental_id}/return", response_model=RentalRead)
def return_rental(
    rental: AuthorizedRentalDep, user: CurrentUser, service: RentalServiceDep
):
    return service.return_rental(rental, user)
