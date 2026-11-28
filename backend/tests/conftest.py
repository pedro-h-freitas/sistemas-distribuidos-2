"""Fixtures compartilhadas: nenhuma conexão com o PostgreSQL real é realizada."""

import os
from datetime import UTC, datetime
from unittest.mock import MagicMock
from uuid import uuid4

import pytest

# Definido antes de importar app.main/app.core.config.
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-only-never-use-in-production")
os.environ.setdefault("ACCESS_TOKEN_MINUTES", "30")
os.environ.setdefault("REFRESH_TOKEN_DAYS", "7")

from app.domains.users.enums import UserRole  # noqa: E402
from app.domains.users.models import AppUser  # noqa: E402


@pytest.fixture
def db_mock():
    return MagicMock()


@pytest.fixture
def user_factory():
    def create(*, role=UserRole.CUSTOMER, email="test@example.com", deleted=False):
        user = AppUser(
            id=uuid4(),
            name="Usuário Teste",
            email=email,
            password_hash="stored-hash",
            role=role,
            deleted_at=datetime.now(UTC) if deleted else None,
        )
        user.created_at = datetime.now(UTC)
        return user

    return create
