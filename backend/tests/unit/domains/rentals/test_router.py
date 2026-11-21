from unittest.mock import Mock
from uuid import uuid4

from app.domains.rentals.models import Rental
from app.domains.rentals.router import (
    create_rental,
    get_my_active_rentals,
    get_rental,
    list_my_rentals,
    list_rentals,
    return_rental,
)
from app.domains.rentals.schemas import RentalCreate


def test_create_route_delegates(user_factory):
    actor, service = user_factory(), Mock()
    data = RentalCreate(copy_ids=[uuid4()])
    assert create_rental(data, actor, service) is service.create.return_value
    service.create.assert_called_once_with(data, actor)


def test_list_mine_route_delegates(user_factory):
    actor, service = user_factory(), Mock()
    assert (
        list_my_rentals(actor, service, page=2, page_size=5)
        is service.list_mine.return_value
    )
    service.list_mine.assert_called_once_with(actor, page=2, page_size=5)


def test_active_mine_route_delegates(user_factory):
    actor, service = user_factory(), Mock()
    assert get_my_active_rentals(actor, service) is service.active_mine.return_value
    service.active_mine.assert_called_once_with(actor)


def test_list_all_route_delegates():
    service = Mock()
    result = list_rentals(None, service, page=3, page_size=10, rental_status="returned")
    assert result is service.list_all.return_value
    service.list_all.assert_called_once_with(page=3, page_size=10, status="returned")


def test_get_route_returns_authorized_dependency():
    rental = Rental(id=uuid4())
    assert get_rental(rental) is rental


def test_return_route_delegates(user_factory):
    rental, actor, service = Rental(id=uuid4()), user_factory(), Mock()
    assert return_rental(rental, actor, service) is service.return_rental.return_value
    service.return_rental.assert_called_once_with(rental, actor)
