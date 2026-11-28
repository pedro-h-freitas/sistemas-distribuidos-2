from app.domains.users.models import AppUser
from app.domains.users.repository import UserRepository


def test_get_by_id(db_mock, user_factory):
    user = user_factory()
    db_mock.get.return_value = user
    assert UserRepository(db_mock).get_by_id(user.id) is user
    db_mock.get.assert_called_once_with(AppUser, user.id)


def test_get_by_email_normalized(db_mock):
    UserRepository(db_mock).get_by_email("USER@EXAMPLE.COM")
    statement = db_mock.scalar.call_args.args[0]
    assert statement.compile().params["email_1"] == "user@example.com"


def test_add_flushes(db_mock, user_factory):
    user = user_factory()
    assert UserRepository(db_mock).add(user) is user
    db_mock.add.assert_called_once_with(user)
    db_mock.flush.assert_called_once()


def test_list_pagination(db_mock, user_factory):
    users = [user_factory(), user_factory(email="second@example.com")]
    db_mock.scalar.return_value = 5
    db_mock.scalars.return_value = users
    items, total = UserRepository(db_mock).list(page=2, page_size=2)
    assert items == users
    assert total == 5
    query = db_mock.scalars.call_args.args[0]
    assert query.compile().params["param_1"] == 2
    assert query.compile().params["param_2"] == 2


def test_list_zero_when_count_is_none(db_mock):
    db_mock.scalar.return_value = None
    db_mock.scalars.return_value = []
    assert UserRepository(db_mock).list(page=1, page_size=20) == ([], 0)
