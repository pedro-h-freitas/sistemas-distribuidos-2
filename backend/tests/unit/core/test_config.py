from app.core.config import Config, get_settings


def test_database_url():
    config = Config(
        jwt_secret_key="secret",
        access_token_minutes=20,
        refresh_token_days=10,
        postgres_user="test",
        postgres_password="pass",
        postgres_host="db",
        postgres_port=5432,
        postgres_db="locadora",
    )
    assert config.database_url == "postgresql+psycopg://test:pass@db:5432/locadora"


def test_settings_are_cached():
    assert get_settings() is get_settings()
