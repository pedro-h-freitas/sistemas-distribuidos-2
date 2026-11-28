from app.core.exceptions import ConflictError, NotFoundError


class UserAlreadyExistsError(ConflictError):
    code = "user_already_exists"
    public_message = "E-mail já cadastrado"


class UserNotFoundError(NotFoundError):
    code = "user_not_found"
    public_message = "Usuário não encontrado"
