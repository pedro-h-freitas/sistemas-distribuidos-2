from app.core.exceptions import BadRequestError, ConflictError, NotFoundError


class MovieNotFoundError(NotFoundError):
    code = "movie_not_found"
    public_message = "Filme não encontrado"


class CopyNotFoundError(NotFoundError):
    code = "movie_copy_not_found"
    public_message = "Cópia não encontrada"


class MovieHasActiveRentalsError(ConflictError):
    code = "movie_has_active_rentals"
    public_message = "O filme possui cópias alugadas"


class CopyIsRentedError(ConflictError):
    code = "movie_copy_is_rented"
    public_message = "A cópia está alugada"


class CopyStatusManagedByRentalsError(BadRequestError):
    code = "copy_status_managed_by_rentals"
    public_message = "O status de aluguel deve ser alterado pelo domínio rentals"
