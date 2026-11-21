"""create movies models

Revision ID: 22fef1640203
Revises: 986a7d691169
Create Date: 2026-11-21 13:28:58.068799

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "22fef1640203"
down_revision: str | Sequence[str] | None = "986a7d691169"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        "movies",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("release_date", sa.Date(), nullable=True),
        sa.Column("duration_minutes", sa.Integer(), nullable=True),
        sa.Column("genre", sa.String(length=100), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "duration_minutes > 0",
            name=op.f("movies_ck_movies_duration_positive_check"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("movies_pkey")),
    )
    op.create_index(op.f("movies_title_idx"), "movies", ["title"], unique=False)
    op.create_table(
        "movie_copies",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("movie_id", sa.UUID(), nullable=False),
        sa.Column(
            "status",
            sa.Enum(
                "available", "rented", "maintenance", name="movie_copy_status_enum"
            ),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(
            ["movie_id"],
            ["movies.id"],
            name=op.f("movie_copies_movie_id_fkey"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("movie_copies_pkey")),
    )
    op.create_index(
        "ix_movie_copies_movie_id_status",
        "movie_copies",
        ["movie_id", "status"],
        unique=False,
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index("ix_movie_copies_movie_id_status", table_name="movie_copies")
    op.drop_table("movie_copies")
    op.drop_index(op.f("movies_title_idx"), table_name="movies")
    op.drop_table("movies")
