from uuid import uuid4


def headers(token):
    return {"Authorization": f"Bearer {token}"}


def test_customer_cannot_manage_users(client, register_user, login_user):
    register_user()
    token = login_user()["access_token"]
    for route in ["/api/v1/users/", f"/api/v1/users/{uuid4()}"]:
        response = client.get(route, headers=headers(token))
        assert response.status_code == 403
        assert response.json()["error"]["code"] == "insufficient_permissions"
    response = client.post(
        "/api/v1/users/employees",
        json={
            "name": "Funcionário",
            "email": "employee@example.com",
            "password": "StrongPass123!",
        },
        headers=headers(token),
    )
    assert response.status_code == 403


def test_customer_can_update_own_profile(client, register_user, login_user):
    register_user()
    token = login_user()["access_token"]
    response = client.patch(
        "/api/v1/users/me",
        json={"name": "Nome Novo", "email": "NEW@EXAMPLE.COM"},
        headers=headers(token),
    )
    assert response.status_code == 200, response.text
    assert response.json()["name"] == "Nome Novo"
    assert response.json()["email"] == "new@example.com"


def test_invalid_user_id_returns_422_for_employee(client, employee_token):
    response = client.get("/api/v1/users/not-a-uuid", headers=headers(employee_token))
    assert response.status_code == 422


def test_unknown_user_returns_404_for_employee(client, employee_token):
    response = client.get(f"/api/v1/users/{uuid4()}", headers=headers(employee_token))
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "user_not_found"


def test_employee_can_create_list_update_and_disable(client, employee_token):
    response = client.post(
        "/api/v1/users/employees",
        json={
            "name": "Novo Funcionário",
            "email": "newemployee@example.com",
            "password": "StrongPass123!",
        },
        headers=headers(employee_token),
    )
    assert response.status_code == 201, response.text
    created = response.json()
    assert created["role"] == "EMPLOYEE"
    listing = client.get(
        "/api/v1/users/?page=1&page_size=10", headers=headers(employee_token)
    )
    assert listing.status_code == 200, listing.text
    assert listing.json()["total"] == 2
    assert any(item["id"] == created["id"] for item in listing.json()["items"])
    response = client.patch(
        f"/api/v1/users/{created['id']}",
        json={"name": "Nome Editado"},
        headers=headers(employee_token),
    )
    assert response.status_code == 200
    assert response.json()["name"] == "Nome Editado"
    response = client.delete(
        f"/api/v1/users/{created['id']}", headers=headers(employee_token)
    )
    assert response.status_code == 204
    assert (
        client.get(
            f"/api/v1/users/{created['id']}", headers=headers(employee_token)
        ).status_code
        == 404
    )
    listing = client.get("/api/v1/users/", headers=headers(employee_token))
    assert listing.json()["total"] == 1


def test_pagination_validation(client, employee_token):
    for path in ["?page=0", "?page_size=0", "?page_size=101"]:
        response = client.get("/api/v1/users/" + path, headers=headers(employee_token))
        assert response.status_code == 422


def test_deleted_account_cannot_use_existing_token(
    client, register_user, login_user, employee_token
):
    user = register_user()
    token = login_user()["access_token"]
    response = client.delete(
        f"/api/v1/users/{user['id']}", headers=headers(employee_token)
    )
    assert response.status_code == 204
    assert client.get("/api/v1/users/me", headers=headers(token)).status_code == 401
