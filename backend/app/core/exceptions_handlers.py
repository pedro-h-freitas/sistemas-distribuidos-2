import logging

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from .exceptions import (
    AppError,
    AuthenticationError,
    AuthorizationError,
    BadRequestError,
    ConflictError,
    NotFoundError,
    ServiceUnavailableError,
)

logger = logging.getLogger(__name__)


def build_error_response(
    exc: AppError,
    status_code: int,
) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={
            "error": {
                "code": exc.code,
                "message": exc.public_message,
            }
        },
    )


async def request_validation_handler(
    request: Request,
    exc: RequestValidationError,
) -> JSONResponse:
    details = [
        {
            "location": list(error["loc"]),
            "code": error["type"],
            "message": error["msg"],
        }
        for error in exc.errors()
    ]
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        content={
            "error": {
                "code": "request_validation_error",
                "message": "Request validation failed",
                "details": details,
            }
        },
    )


async def bad_request_handler(
    request: Request,
    exc: BadRequestError,
) -> JSONResponse:
    return build_error_response(exc, status.HTTP_400_BAD_REQUEST)


async def authentication_handler(
    request: Request,
    exc: AuthenticationError,
) -> JSONResponse:
    response = build_error_response(
        exc,
        status.HTTP_401_UNAUTHORIZED,
    )

    response.headers["WWW-Authenticate"] = "Bearer"

    return response


async def authorization_handler(
    request: Request,
    exc: AuthorizationError,
) -> JSONResponse:
    return build_error_response(exc, status.HTTP_403_FORBIDDEN)


async def not_found_handler(
    request: Request,
    exc: NotFoundError,
) -> JSONResponse:
    return build_error_response(exc, status.HTTP_404_NOT_FOUND)


async def conflict_handler(
    request: Request,
    exc: ConflictError,
) -> JSONResponse:
    return build_error_response(exc, status.HTTP_409_CONFLICT)


async def service_unavailable_handler(
    request: Request,
    exc: ServiceUnavailableError,
) -> JSONResponse:
    return build_error_response(exc, status.HTTP_503_SERVICE_UNAVAILABLE)


def register_exception_handlers(app: FastAPI) -> None:
    app.add_exception_handler(RequestValidationError, request_validation_handler)
    app.add_exception_handler(BadRequestError, bad_request_handler)
    app.add_exception_handler(AuthenticationError, authentication_handler)
    app.add_exception_handler(AuthorizationError, authorization_handler)
    app.add_exception_handler(NotFoundError, not_found_handler)
    app.add_exception_handler(ConflictError, conflict_handler)
    app.add_exception_handler(ServiceUnavailableError, service_unavailable_handler)
