from uuid import uuid4

import pytest

from app.domains.movies.routers import router as movies_router
from app.main import app

BASE = "/api/v1"


@pytest.fixture
def movie_client(client):
    # O app.zip fornecido ainda não inclui movies no core/api_router.py.
    # Monta as rotas só neste teste; não modifica conftest nem código de produção.
    previous_count = len(app.router.routes)
    if not any(
        getattr(route, "path", "").startswith(f"{BASE}/movies")
        for route in app.router.routes
    ):
        app.include_router(movies_router, prefix=BASE)
    try:
        yield client
    finally:
        del app.router.routes[previous_count:]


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


def test_catalog_is_public_and_movie_details_accessible(movie_client, create_movie):
    movie = create_movie(title="Interestelar", genre="Ficção", duration_minutes=169)
    response = movie_client.get(f"{BASE}/movies/")
    assert response.status_code == 200, response.text
    assert response.json()["total"] == 1
    assert response.json()["items"][0]["id"] == movie["id"]
    detail = movie_client.get(f"{BASE}/movies/{movie['id']}")
    assert detail.status_code == 200
    assert detail.json()["title"] == "Interestelar"


def test_listing_search_genre_available_and_pagination(
    movie_client, create_movie, employee_token
):
    a = create_movie(title="Alpha", genre="Drama")
    create_movie(title="Bravo", genre="Comédia")
    create_movie(title="Charlie", genre="Drama")
    response = movie_client.post(
        f"{BASE}/movies/{a['id']}/copies",
        json={"quantity": 2},
        headers=auth(employee_token),
    )
    assert response.status_code == 201, response.text

    def titles(query):
        resp = movie_client.get(f"{BASE}/movies/", params=query)
        assert resp.status_code == 200, resp.text
        return resp.json()

    assert titles({"search": "alp"})["total"] == 1
    assert titles({"genre": "DRAMA"})["total"] == 2
    assert titles({"available": True})["total"] == 1
    assert titles({"available": False})["total"] == 2
    paged = titles({"page": 2, "page_size": 1})
    assert paged["total"] == 3 and len(paged["items"]) == 1
    assert paged["items"][0]["title"] == "Bravo"


@pytest.mark.parametrize(
    "params",
    [{"page": 0}, {"page_size": 0}, {"page_size": 101}, {"search": ""}, {"genre": ""}],
)
def test_invalid_catalog_query_returns_422(movie_client, params):
    assert movie_client.get(f"{BASE}/movies/", params=params).status_code == 422


def test_missing_or_invalid_movie_id(movie_client):
    assert (
        movie_client.get(f"{BASE}/movies/{uuid4()}").json()["error"]["code"]
        == "movie_not_found"
    )
    assert movie_client.get(f"{BASE}/movies/not-uuid").status_code == 422


def test_customer_cannot_manage_movies(
    movie_client, register_user, login_user, create_movie
):
    movie = create_movie()
    register_user()
    token = login_user()["access_token"]
    paths = [
        ("post", f"{BASE}/movies/", {"title": "Outro"}),
        ("patch", f"{BASE}/movies/{movie['id']}", {"title": "Outro"}),
        ("delete", f"{BASE}/movies/{movie['id']}", None),
        ("get", f"{BASE}/movies/{movie['id']}/copies", None),
        ("post", f"{BASE}/movies/{movie['id']}/copies", {"quantity": 1}),
    ]
    for method, path, data in paths:
        response = getattr(movie_client, method)(
            path, headers=auth(token), **({"json": data} if data is not None else {})
        )
        assert response.status_code == 403, (path, response.text)
    assert (
        movie_client.post(f"{BASE}/movies/", json={"title": "Novo"}).status_code == 401
    )


def test_employee_crud_and_soft_delete(movie_client, create_movie, employee_token):
    movie = create_movie(title="Antes", duration_minutes=90)
    path = f"{BASE}/movies/{movie['id']}"
    updated = movie_client.patch(
        path,
        json={"title": "Depois", "description": "Sinopse"},
        headers=auth(employee_token),
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["title"] == "Depois"
    assert updated.json()["duration_minutes"] == 90
    deleted = movie_client.delete(path, headers=auth(employee_token))
    assert deleted.status_code == 204
    assert movie_client.get(path).status_code == 404
    assert movie_client.get(f"{BASE}/movies/").json()["total"] == 0


def test_movie_payload_validations(movie_client, create_movie, employee_token):
    for payload in [{"title": ""}, {"title": "X", "duration_minutes": 0}]:
        assert (
            movie_client.post(
                f"{BASE}/movies/", json=payload, headers=auth(employee_token)
            ).status_code
            == 422
        )
    movie = create_movie()
    assert (
        movie_client.patch(
            f"{BASE}/movies/{movie['id']}",
            json={"title": None},
            headers=auth(employee_token),
        ).status_code
        == 422
    )
