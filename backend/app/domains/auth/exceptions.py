from app.core.exceptions import AuthenticationError, AuthorizationError


class InvalidCredentialsError(AuthenticationError):
    code = "invalid_credentials"
    public_message = "Credenciais inválidas"


class InvalidTokenError(AuthenticationError):
    code = "invalid_token"
    public_message = "Token inválido ou expirado"


class InsufficientPermissionsError(AuthorizationError):
    code = "insufficient_permissions"
    public_message = "Permissão insuficiente"
