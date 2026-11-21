"""Integração HTTP + SQLAlchemy real, com banco SQLite temporário por teste."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import get_session
from app.core.models import Base
from app.domains.auth.models import AuthSession  # noqa: F401
from app.domains.movies.models import Movie, MovieCopy  # noqa: F401
from app.domains.rentals.models import Rental, RentalItem  # noqa: F401
from app.domains.users.models import AppUser  # noqa: F401
from app.main import app


@pytest.fixture
def client():
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(connection, _record):
        connection.execute("PRAGMA foreign_keys=ON")

    Base.metadata.create_all(engine)
    session_factory = sessionmaker(bind=engine, expire_on_commit=False)

    def test_session():
        with session_factory() as session:
            yield session

    app.state.test_engine = engine
    app.dependency_overrides[get_session] = test_session
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()
        del app.state.test_engine
        Base.metadata.drop_all(engine)
        engine.dispose()


@pytest.fixture
def register_user(client):
    def register(
        *, email="customer@example.com", password="StrongPass123!", name="Cliente Teste"
    ):
        response = client.post(
            "/api/v1/auth/register",
            json={
                "name": name,
                "email": email,
                "password": password,
            },
        )
        assert response.status_code == 201, response.text
        return response.json()

    return register


@pytest.fixture
def login_user(client):
    def login(*, email="customer@example.com", password="StrongPass123!"):
        response = client.post(
            "/api/v1/auth/login",
            json={
                "email": email,
                "password": password,
            },
        )
        assert response.status_code == 200, response.text
        return response.json()

    return login


@pytest.fixture
def employee_token(client, register_user, login_user):
    """Promove usuário com DB isolado apenas para exercitar autorização real."""
    employee = register_user(email="staff@example.com", name="Funcionário")
    # A mesma conexão SQLite StaticPool é compartilhada por todas as sessões do teste.
    from uuid import UUID

    from sqlalchemy import update

    from app.domains.users.enums import UserRole

    session_factory = sessionmaker(bind=client.app.state.test_engine)
    with session_factory() as session:
        session.execute(
            update(AppUser)
            .where(AppUser.id == UUID(employee["id"]))
            .values(role=UserRole.EMPLOYEE)
        )
        session.commit()
    return login_user(email="staff@example.com")["access_token"]
