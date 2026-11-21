from unittest.mock import Mock
from uuid import uuid4

from app.domains.movies.models import MovieCopy
from app.domains.movies.routers import copies as copy_routes
from app.domains.movies.schemas import (
    MovieCopyUpdate,
)


def test_copy_route_delegations():
    copy = MovieCopy(id=uuid4(), movie_id=uuid4())
    service = Mock()
    service.update.return_value = copy
    assert copy_routes.get_copy(copy, None) is copy
    data = MovieCopyUpdate(status="maintenance")
    assert copy_routes.update_copy(copy, data, service, None) is copy
    service.update.assert_called_once_with(copy, data)
    copy_routes.delete_copy(copy, service, None)
    service.disable.assert_called_once_with(copy)
