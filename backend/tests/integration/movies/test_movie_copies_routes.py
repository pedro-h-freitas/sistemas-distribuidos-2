from uuid import UUID, uuid4

import pytest
from sqlalchemy import select
from sqlalchemy.orm import sessionmaker

from app.domains.movies.enums import MovieCopyStatus
from app.domains.movies.models import MovieCopy  # registra tabelas antes do create_all

BASE = "/api/v1"


@pytest.fixture
def movie_client(client):
    return client


@pytest.fixture
def create_movie(movie_client, employee_token):
    def create(*, title="Filme Original", **kwargs):
        response = movie_client.post(
            f"{BASE}/movies/",
            json={"title": title, **kwargs},
            headers=auth(employee_token),
        )
        assert response.status_code == 201, response.text
        return response.json()

    return create


def auth(token):
    return {"Authorization": f"Bearer {token}"}


def test_copies_crud_and_soft_delete(movie_client, create_movie, employee_token):
    movie = create_movie()
    path = f"{BASE}/movies/{movie['id']}/copies"
    created = movie_client.post(
        path, json={"quantity": 3, "status": "available"}, headers=auth(employee_token)
    )
    assert created.status_code == 201, created.text
    copies = created.json()
    assert len(copies) == 3 and len({x["id"] for x in copies}) == 3
    listing = movie_client.get(path, headers=auth(employee_token))
    assert listing.status_code == 200 and len(listing.json()) == 3
    copy_path = f"{BASE}/copies/{copies[0]['id']}"
    read = movie_client.get(copy_path, headers=auth(employee_token))
    assert read.status_code == 200 and read.json()["status"] == "available"
    changed = movie_client.patch(
        copy_path, json={"status": "maintenance"}, headers=auth(employee_token)
    )
    assert changed.status_code == 200 and changed.json()["status"] == "maintenance"
    assert (
        movie_client.delete(copy_path, headers=auth(employee_token)).status_code == 204
    )
    assert movie_client.get(copy_path, headers=auth(employee_token)).status_code == 404
    assert len(movie_client.get(path, headers=auth(employee_token)).json()) == 2


def test_reject_rented_status_from_movie_api(
    movie_client, create_movie, employee_token
):
    movie = create_movie()
    path = f"{BASE}/movies/{movie['id']}/copies"
    resp = movie_client.post(
        path, json={"status": "rented"}, headers=auth(employee_token)
    )
    assert (
        resp.status_code == 400
        and resp.json()["error"]["code"] == "copy_status_managed_by_rentals"
    )
    created = movie_client.post(
        path, json={"quantity": 1}, headers=auth(employee_token)
    ).json()[0]
    cp = f"{BASE}/copies/{created['id']}"
    resp = movie_client.patch(
        cp, json={"status": "rented"}, headers=auth(employee_token)
    )
    assert (
        resp.status_code == 400
        and resp.json()["error"]["code"] == "copy_status_managed_by_rentals"
    )


def test_rented_copy_blocks_updates_deletion_and_movie_deletion(
    movie_client, create_movie, employee_token
):
    movie = create_movie()
    created = movie_client.post(
        f"{BASE}/movies/{movie['id']}/copies", json={}, headers=auth(employee_token)
    ).json()[0]
    factory = sessionmaker(bind=movie_client.app.state.test_engine)
    with factory() as session:
        copy = session.scalar(
            select(MovieCopy).where(MovieCopy.id == UUID(created["id"]))
        )
        assert copy is not None
        copy.status = MovieCopyStatus.RENTED  # simula aluguel pelo domínio rentals
        session.commit()
    cp = f"{BASE}/copies/{created['id']}"
    for method, path, data, code in [
        ("patch", cp, {"status": "maintenance"}, "movie_copy_is_rented"),
        ("delete", cp, None, "movie_copy_is_rented"),
        ("delete", f"{BASE}/movies/{movie['id']}", None, "movie_has_active_rentals"),
    ]:
        response = getattr(movie_client, method)(
            path,
            headers=auth(employee_token),
            **({"json": data} if data is not None else {}),
        )
        assert response.status_code == 409, response.text
        assert response.json()["error"]["code"] == code
    assert movie_client.get(f"{BASE}/movies/{movie['id']}").status_code == 200


def test_invalid_copy_quantity_and_missing_ids(
    movie_client, create_movie, employee_token
):
    movie = create_movie()
    path = f"{BASE}/movies/{movie['id']}/copies"
    for quantity in [0, 101]:
        assert (
            movie_client.post(
                path, json={"quantity": quantity}, headers=auth(employee_token)
            ).status_code
            == 422
        )
    unknown = movie_client.get(f"{BASE}/copies/{uuid4()}", headers=auth(employee_token))
    assert (
        unknown.status_code == 404
        and unknown.json()["error"]["code"] == "movie_copy_not_found"
    )
    assert (
        movie_client.get(
            f"{BASE}/copies/invalid", headers=auth(employee_token)
        ).status_code
        == 422
    )
    assert (
        movie_client.get(
            f"{BASE}/movies/{uuid4()}/copies", headers=auth(employee_token)
        ).status_code
        == 404
    )


def test_customer_cannot_manage_copies(
    movie_client, create_movie, employee_token, register_user, login_user
):
    movie = create_movie()
    created = movie_client.post(
        f"{BASE}/movies/{movie['id']}/copies", json={}, headers=auth(employee_token)
    ).json()[0]
    register_user()
    customer = auth(login_user()["accessToken"])
    path = f"{BASE}/copies/{created['id']}"
    assert movie_client.get(path, headers=customer).status_code == 403
    assert (
        movie_client.patch(
            path, json={"status": "maintenance"}, headers=customer
        ).status_code
        == 403
    )
    assert movie_client.delete(path, headers=customer).status_code == 403


def test_copy_listing_by_role(
    movie_client, create_movie, employee_token, register_user, login_user
):
    movie = create_movie()
    path = f"{BASE}/movies/{movie['id']}/copies"
    staff = auth(employee_token)
    available = movie_client.post(path, json={"quantity": 2}, headers=staff).json()
    maintenance = movie_client.post(
        path, json={"status": "maintenance"}, headers=staff
    ).json()[0]
    register_user()
    customer = auth(login_user()["accessToken"])
    rented = movie_client.post(
        f"{BASE}/rentals/", json={"copyIds": [available[0]["id"]]}, headers=customer
    )
    assert rented.status_code == 201, rented.text
    assert movie_client.get(path).status_code == 401
    result = movie_client.get(path, headers=customer)
    assert result.status_code == 200
    assert [x["id"] for x in result.json()] == [available[1]["id"]]
    result = movie_client.get(path, headers=staff)
    assert result.status_code == 200
    assert {x["id"]: x["status"] for x in result.json()} == {
        available[0]["id"]: "rented",
        available[1]["id"]: "available",
        maintenance["id"]: "maintenance",
    }
