from datetime import date
from uuid import UUID

from pydantic import ConfigDict, Field, model_validator

from app.core.schemas import APIModel

from .enums import MovieCopyStatus


class MovieCreate(APIModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = None
    release_date: date | None = None
    duration_minutes: int | None = Field(default=None, gt=0)
    genre: str | None = Field(default=None, max_length=100)


class MovieUpdate(APIModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    release_date: date | None = None
    duration_minutes: int | None = Field(default=None, gt=0)
    genre: str | None = Field(default=None, max_length=100)

    @model_validator(mode="after")
    def title_cannot_be_null(self):
        if "title" in self.model_fields_set and self.title is None:
            raise ValueError("O título não pode ser nulo")
        return self


class MovieRead(MovieCreate):
    model_config = ConfigDict(from_attributes=True)

    id: UUID


class MoviePage(APIModel):
    items: list[MovieRead]
    total: int
    page: int
    page_size: int


class MovieCopyCreate(APIModel):
    status: MovieCopyStatus = MovieCopyStatus.AVAILABLE


class MovieCopiesCreate(MovieCopyCreate):
    quantity: int = Field(default=1, ge=1, le=100)


class MovieCopyUpdate(APIModel):
    status: MovieCopyStatus | None = None


class MovieCopyRead(APIModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    movie_id: UUID
    status: MovieCopyStatus
