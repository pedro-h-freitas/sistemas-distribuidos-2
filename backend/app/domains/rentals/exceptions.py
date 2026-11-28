from app.core.exceptions import (
    AuthorizationError,
    BadRequestError,
    ConflictError,
    NotFoundError,
)


class RentalNotFoundError(NotFoundError):
    code = "rental_not_found"
    public_message = "Aluguel não encontrado"


class RentalAccessDeniedError(AuthorizationError):
    code = "rental_access_denied"
    public_message = "Sem permissão para acessar este aluguel"


class ActiveRentalExistsError(ConflictError):
    code = "active_rental_exists"
    public_message = "Você já possui um aluguel ativo"


class RentalAlreadyReturnedError(ConflictError):
    code = "rental_already_returned"
    public_message = "Este aluguel já foi devolvido"


class RentalCopyNotFoundError(NotFoundError):
    code = "rental_copy_not_found"
    public_message = "Uma ou mais cópias não foram encontradas"


class RentalCopyUnavailableError(ConflictError):
    code = "rental_copy_unavailable"
    public_message = "Uma ou mais cópias não estão disponíveis para aluguel"


class DuplicateRentalCopiesError(BadRequestError):
    code = "duplicate_rental_copies"
    public_message = "Uma cópia não pode aparecer mais de uma vez no mesmo aluguel"
