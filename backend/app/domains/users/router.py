from uuid import UUID

from fastapi import APIRouter, Query, Response, status

from app.domains.auth.dependencies import CurrentUser, Employee

from .dependencies import UserServiceDep
from .models import UserRole
from .schemas import UserCreate, UserList, UserRead, UserUpdate

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me", response_model=UserRead)
def get_me(user: CurrentUser):
    return user


@router.patch("/me", response_model=UserRead)
def update_me(data: UserUpdate, user: CurrentUser, service: UserServiceDep):
    return service.update(user.id, data)


@router.get("/", response_model=UserList)
def list_users(
    _: Employee,
    service: UserServiceDep,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    items, total = service.list(page=page, page_size=page_size)
    return UserList(items=items, total=total, page=page, page_size=page_size)


@router.post("/employees", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def create_employee(data: UserCreate, _: Employee, service: UserServiceDep):
    return service.create(data, role=UserRole.EMPLOYEE)


@router.get("/{user_id}", response_model=UserRead)
def get_user(user_id: UUID, _: Employee, service: UserServiceDep):
    return service.get(user_id)


@router.patch("/{user_id}", response_model=UserRead)
def update_user(user_id: UUID, data: UserUpdate, _: Employee, service: UserServiceDep):
    return service.update(user_id, data)


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(user_id: UUID, _: Employee, service: UserServiceDep):
    service.disable(user_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
