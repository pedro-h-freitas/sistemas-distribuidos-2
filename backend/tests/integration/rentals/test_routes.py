from uuid import UUID, uuid4

import pytest
from sqlalchemy import select
from sqlalchemy.orm import sessionmaker

from app.domains.movies.enums import MovieCopyStatus
from app.domains.movies.models import Movie, MovieCopy  # registra tabelas
from app.domains.rentals.router import router as rental_router
from app.main import app

BASE = "/api/v1"


def auth(token):
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def rental_client(client):
    """Não modifica os conftests nem duplica a montagem do router."""
    old_count = len(app.router.routes)
    if not any(
        getattr(r, "path", "").startswith(BASE + "/rentals") for r in app.router.routes
    ):
        app.include_router(rental_router, prefix=BASE)
    try:
        yield client
    finally:
        del app.router.routes[old_count:]


@pytest.fixture
def rental_setup(rental_client, register_user, login_user, employee_token):
    customer = register_user(email="renter@example.com")
    other = register_user(email="other@example.com")
    token = login_user(email="renter@example.com")["access_token"]
    other_token = login_user(email="other@example.com")["access_token"]
    with sessionmaker(bind=rental_client.app.state.test_engine)() as session:
        movie = Movie(title="Filme integração")
        session.add(movie)
        session.flush()
        copies = [MovieCopy(movie_id=movie.id) for _ in range(3)]
        session.add_all(copies)
        session.commit()
        ids = [str(x.id) for x in copies]
    return {
        "customer": customer,
        "other": other,
        "token": token,
        "other_token": other_token,
        "employee_token": employee_token,
        "ids": ids,
    }


def create(client, setup, ids=None):
    return client.post(
        BASE + "/rentals/",
        json={"copy_ids": ids or setup["ids"][:1]},
        headers=auth(setup["token"]),
    )


def test_create_and_return_changes_copy_status(rental_client, rental_setup):
    ids = rental_setup["ids"][:2]
    response = create(rental_client, rental_setup, ids)
    assert response.status_code == 201, response.text
    rental = response.json()
    assert rental["user_id"] == rental_setup["customer"]["id"]
    assert {x["copy_id"] for x in rental["items"]} == set(ids)
    assert rental["returned_at"] is None
    with sessionmaker(bind=rental_client.app.state.test_engine)() as session:
        assert {
            str(c.id)
            for c in session.scalars(
                select(MovieCopy).where(MovieCopy.status == MovieCopyStatus.RENTED)
            ).all()
        } == set(ids)
    response = rental_client.post(
        f"{BASE}/rentals/{rental['id']}/return", headers=auth(rental_setup["token"])
    )
    assert response.status_code == 200, response.text
    assert response.json()["returned_at"] is not None
    with sessionmaker(bind=rental_client.app.state.test_engine)() as session:
        copies = session.scalars(select(MovieCopy)).all()
        assert all(c.status.value == "available" for c in copies)
    response = rental_client.post(
        f"{BASE}/rentals/{rental['id']}/return", headers=auth(rental_setup["token"])
    )
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "rental_already_returned"


def test_active_rental_blocks_second_and_lists(rental_client, rental_setup):
    created = create(rental_client, rental_setup)
    assert created.status_code == 201, created.text
    second = create(rental_client, rental_setup, rental_setup["ids"][1:2])
    assert second.status_code == 409
    assert second.json()["error"]["code"] == "active_rental_exists"
    mine = rental_client.get(
        BASE + "/rentals/me?page=1&page_size=10", headers=auth(rental_setup["token"])
    )
    assert mine.status_code == 200, mine.text
    assert mine.json()["total"] == 1 and len(mine.json()["items"]) == 1
    active = rental_client.get(
        BASE + "/rentals/me/active", headers=auth(rental_setup["token"])
    )
    assert active.status_code == 200 and active.json()["id"] == created.json()["id"]
    assert (
        rental_client.get(
            BASE + "/rentals/me/active", headers=auth(rental_setup["other_token"])
        ).json()
        is None
    )


def test_access_control_owner_other_employee(rental_client, rental_setup):
    created = create(rental_client, rental_setup).json()
    path = BASE + "/rentals/" + created["id"]
    other = auth(rental_setup["other_token"])
    staff = auth(rental_setup["employee_token"])
    assert rental_client.get(path, headers=other).status_code == 403
    assert rental_client.post(path + "/return", headers=other).status_code == 403
    assert rental_client.get(path, headers=staff).status_code == 200
    assert (
        rental_client.get(path, headers=auth(rental_setup["token"])).status_code == 200
    )
    assert rental_client.post(path + "/return", headers=staff).status_code == 200
    assert (
        rental_client.post(
            BASE + "/rentals/",
            json={"copy_ids": rental_setup["ids"][1:]},
            headers=staff,
        ).status_code
        == 403
    )
    assert rental_client.get(BASE + "/rentals/me", headers=staff).status_code == 403
    assert (
        rental_client.get(
            BASE + "/rentals/", headers=auth(rental_setup["token"])
        ).status_code
        == 403
    )


def test_employee_filters_status_and_lists_all(rental_client, rental_setup):
    created = create(rental_client, rental_setup)
    assert created.status_code == 201
    staff = auth(rental_setup["employee_token"])
    active = rental_client.get(BASE + "/rentals/?status=active", headers=staff)
    returned = rental_client.get(BASE + "/rentals/?status=returned", headers=staff)
    assert active.status_code == 200 and active.json()["total"] == 1
    assert returned.status_code == 200 and returned.json()["total"] == 0
    assert (
        rental_client.post(
            BASE + "/rentals/" + created.json()["id"] + "/return", headers=staff
        ).status_code
        == 200
    )
    assert (
        rental_client.get(BASE + "/rentals/?status=active", headers=staff).json()[
            "total"
        ]
        == 0
    )
    assert (
        rental_client.get(BASE + "/rentals/?status=returned", headers=staff).json()[
            "total"
        ]
        == 1
    )


def test_validation_and_authentication(rental_client, rental_setup):
    token = auth(rental_setup["token"])
    base = BASE + "/rentals/"
    for ids in [[], ["not-a-uuid"]]:
        assert (
            rental_client.post(base, json={"copy_ids": ids}, headers=token).status_code
            == 422
        )
    duplicate = rental_setup["ids"][0]
    response = rental_client.post(
        base, json={"copy_ids": [duplicate, duplicate]}, headers=token
    )
    assert (
        response.status_code == 400
        and response.json()["error"]["code"] == "duplicate_rental_copies"
    )
    assert rental_client.post(base, json={"copy_ids": [duplicate]}).status_code == 401
    assert rental_client.get(base + "me").status_code == 401
    assert rental_client.get(base + "invalid-id", headers=token).status_code == 422
    assert rental_client.get(base + str(uuid4()), headers=token).status_code == 404
    for suffix in ["me?page=0", "me?page_size=101", "?status=invalid", "?page_size=0"]:
        assert (
            rental_client.get(
                base + suffix,
                headers=auth(rental_setup["employee_token"])
                if suffix.startswith("?")
                else token,
            ).status_code
            == 422
        )


def test_unavailable_unknown_and_re_rent_after_return(rental_client, rental_setup):
    token = auth(rental_setup["token"])
    unknown = rental_client.post(
        BASE + "/rentals/", json={"copy_ids": [str(uuid4())]}, headers=token
    )
    assert (
        unknown.status_code == 404
        and unknown.json()["error"]["code"] == "rental_copy_not_found"
    )
    with sessionmaker(bind=rental_client.app.state.test_engine)() as session:
        copy = session.get(MovieCopy, UUID(rental_setup["ids"][0]))
        copy.status = MovieCopyStatus.MAINTENANCE
        session.commit()
    unavailable = create(rental_client, rental_setup)
    assert unavailable.status_code == 409
    assert unavailable.json()["error"]["code"] == "rental_copy_unavailable"
    first = create(rental_client, rental_setup, rental_setup["ids"][1:2])
    assert first.status_code == 201, first.text
    assert (
        rental_client.post(
            BASE + "/rentals/" + first.json()["id"] + "/return", headers=token
        ).status_code
        == 200
    )
    second = create(rental_client, rental_setup, rental_setup["ids"][2:3])
    assert second.status_code == 201, second.text
    mine = rental_client.get(BASE + "/rentals/me", headers=token).json()
    assert mine["total"] == 2
