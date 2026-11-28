class AppError(Exception):
    code = "application_error"
    public_message = "Application error"


class BadRequestError(AppError):
    pass


class AuthenticationError(AppError):
    pass


class AuthorizationError(AppError):
    pass


class NotFoundError(AppError):
    pass


class ConflictError(AppError):
    pass


class ServiceUnavailableError(AppError):
    pass
