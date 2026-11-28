from unittest.mock import MagicMock, patch

from app.core.database import get_session


def test_get_session_closes_session():
    session = MagicMock()
    context = MagicMock()
    context.__enter__.return_value = session
    with patch("app.core.database.SessionLocal", return_value=context):
        iterator = get_session()
        assert next(iterator) is session
        try:
            next(iterator)
        except StopIteration:
            pass
        else:
            raise AssertionError("get_session should yield once")
    context.__exit__.assert_called_once()
