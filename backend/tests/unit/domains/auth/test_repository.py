from uuid import uuid4

from app.domains.auth.models import AuthSession
from app.domains.auth.repository import AuthRepository


def test_add_flushes(db_mock):
    session = AuthSession(id=uuid4())
    assert AuthRepository(db_mock).add(session) is session
    db_mock.add.assert_called_once_with(session)
    db_mock.flush.assert_called_once()


def test_get_without_lock(db_mock):
    session_id = uuid4()
    AuthRepository(db_mock).get(session_id)
    db_mock.get.assert_called_once_with(AuthSession, session_id)


def test_get_with_lock(db_mock):
    session_id = uuid4()
    AuthRepository(db_mock).get(session_id, lock=True)
    db_mock.scalar.assert_called_once()
    query = db_mock.scalar.call_args.args[0]
    assert query._for_update_arg is not None
