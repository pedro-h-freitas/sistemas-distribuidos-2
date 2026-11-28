from app.domains.users.dependencies import get_user_service
from app.domains.users.service import UserService


def test_get_user_service(db_mock):
    service = get_user_service(db_mock)
    assert isinstance(service, UserService)
    assert service.db is db_mock
