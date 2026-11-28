from unittest.mock import Mock
from uuid import uuid4

from app.domains.rentals.dependencies import (
    get_authorized_rental,
    get_rental,
    get_rental_service,
)
from app.domains.rentals.models import Rental
from app.domains.rentals.service import RentalService


def test_service_dependency_uses_session(db_mock):
    service = get_rental_service(db_mock)
    assert isinstance(service, RentalService)
    assert service.db is db_mock


def test_get_rental_delegates_to_service():
    service = Mock()
    rental_id = uuid4()
    rental = Rental(id=rental_id)
    service.get.return_value = rental
    assert get_rental(rental_id, service) is rental
    service.get.assert_called_once_with(rental_id)


def test_get_authorized_rental_delegates_to_service(user_factory):
    actor = user_factory()
    rental = Rental(id=uuid4())
    service = Mock()
    service.get_for_actor.return_value = rental
    assert get_authorized_rental(rental, actor, service) is rental
    service.get_for_actor.assert_called_once_with(rental, actor)
