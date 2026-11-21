from uuid import uuid4


def auth_header(token):
    return {"Authorization": f"Bearer {token}"}


def test_register_login_get_me(client, register_user, login_user):
    user = register_user()
    tokens = login_user()
    response = client.get(
        "/api/v1/users/me", headers=auth_header(tokens["access_token"])
    )
    assert response.status_code == 200, response.text
    assert response.json()["id"] == user["id"]
    assert response.json()["role"] == "CUSTOMER"
    assert "password_hash" not in response.json()


def test_duplicate_registration_returns_409(client, register_user):
    register_user()
    response = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Outro Cliente",
            "email": "CUSTOMER@EXAMPLE.COM",
            "password": "StrongPass123!",
        },
    )
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "user_already_exists"


def test_invalid_registration_returns_422(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "name": "A",
            "email": "invalid",
            "password": "short",
        },
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "request_validation_error"


def test_invalid_password_and_unknown_account(client, register_user):
    register_user()
    for email, password in [
        ("customer@example.com", "incorrect"),
        ("unknown@example.com", "StrongPass123!"),
    ]:
        response = client.post(
            "/api/v1/auth/login", json={"email": email, "password": password}
        )
        assert response.status_code == 401
        assert response.json()["error"]["code"] == "invalid_credentials"


def test_refresh_rotates_token_and_rejects_previous_refresh(
    client, register_user, login_user
):
    register_user()
    tokens = login_user()
    response = client.post(
        "/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]}
    )
    assert response.status_code == 200, response.text
    new_tokens = response.json()
    assert new_tokens["refresh_token"] != tokens["refresh_token"]
    replay = client.post(
        "/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]}
    )
    assert replay.status_code == 401
    assert replay.json()["error"]["code"] == "invalid_token"


def test_logout_invalidates_access_and_refresh(client, register_user, login_user):
    register_user()
    tokens = login_user()
    response = client.post(
        "/api/v1/auth/logout", headers=auth_header(tokens["access_token"])
    )
    assert response.status_code == 200
    assert response.json()["detail"] == "Sessão encerrada"
    assert (
        client.get(
            "/api/v1/users/me", headers=auth_header(tokens["access_token"])
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]}
        ).status_code
        == 401
    )


def test_protected_route_needs_valid_bearer(client):
    for headers in [
        {},
        {"Authorization": "Basic abc"},
        {"Authorization": "Bearer garbage"},
    ]:
        response = client.get("/api/v1/users/me", headers=headers)
        assert response.status_code == 401
        assert response.headers["WWW-Authenticate"] == "Bearer"


def test_refresh_rejects_access_token(client, register_user, login_user):
    register_user()
    tokens = login_user()
    response = client.post(
        "/api/v1/auth/refresh", json={"refresh_token": tokens["access_token"]}
    )
    assert response.status_code == 401


def test_refresh_rejects_arbitrary_token(client):
    response = client.post("/api/v1/auth/refresh", json={"refresh_token": str(uuid4())})
    assert response.status_code == 401
