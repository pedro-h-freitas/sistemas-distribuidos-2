import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel

from app.core.exceptions import (
    AuthenticationError,
    AuthorizationError,
    BadRequestError,
    ConflictError,
    NotFoundError,
    ServiceUnavailableError,
)
from app.core.exceptions_handlers import register_exception_handlers


@pytest.mark.parametrize(
    "exception,status_code",
    [
        (BadRequestError, 400),
        (AuthenticationError, 401),
        (AuthorizationError, 403),
        (NotFoundError, 404),
        (ConflictError, 409),
        (ServiceUnavailableError, 503),
    ],
)
def test_registered_error_handlers(exception, status_code):
    app = FastAPI()
    register_exception_handlers(app)

    @app.get("/error")
    def raise_error():
        raise exception()

    response = TestClient(app).get("/error")
    assert response.status_code == status_code
    assert response.json()["error"]["code"] == exception.code
    if status_code == 401:
        assert response.headers["WWW-Authenticate"] == "Bearer"


def test_validation_error_format():
    app = FastAPI()
    register_exception_handlers(app)

    class Input(BaseModel):
        amount: int

    @app.post("/validate")
    def validate(data: Input):
        return data

    response = TestClient(app).post("/validate", json={"amount": "bad"})
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "request_validation_error"
    assert response.json()["error"]["details"]
