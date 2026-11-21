from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class RentalCreate(BaseModel):
    copy_ids: list[UUID] = Field(min_length=1)


class RentalItemRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    rental_id: UUID
    copy_id: UUID


class RentalRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    rented_at: datetime
    returned_at: datetime | None
    items: list[RentalItemRead]


class RentalPage(BaseModel):
    items: list[RentalRead]
    total: int
    page: int
    page_size: int
