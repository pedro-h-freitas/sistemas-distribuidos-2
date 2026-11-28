from datetime import datetime
from uuid import UUID

from pydantic import ConfigDict, Field

from app.core.schemas import APIModel


class RentalCreate(APIModel):
    copy_ids: list[UUID] = Field(min_length=1)


class RentalItemRead(APIModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    rental_id: UUID
    copy_id: UUID
    movie_title: str | None = None


class RentalRead(APIModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    rented_at: datetime
    returned_at: datetime | None
    items: list[RentalItemRead]


class RentalPage(APIModel):
    items: list[RentalRead]
    total: int
    page: int
    page_size: int
