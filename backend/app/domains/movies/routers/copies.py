from fastapi import APIRouter, status

from app.domains.auth.dependencies import Employee

from ..dependencies import MovieCopyDep, MovieCopyServiceDep
from ..schemas import MovieCopyRead, MovieCopyUpdate

router = APIRouter(prefix="/copies", tags=["movies"])


@router.get("/{copy_id}", response_model=MovieCopyRead)
def get_copy(copy: MovieCopyDep, _: Employee):
    return copy


@router.patch("/{copy_id}", response_model=MovieCopyRead)
def update_copy(
    copy: MovieCopyDep, data: MovieCopyUpdate, service: MovieCopyServiceDep, _: Employee
):
    return service.update(copy, data)


@router.delete("/{copy_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_copy(copy: MovieCopyDep, service: MovieCopyServiceDep, _: Employee) -> None:
    service.disable(copy)
