"""create rentals and rental_items tables

Revision ID: 92ae68d4575f
Revises: 22fef1640203
Create Date: 2026-11-21 18:13:47.036506

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "92ae68d4575f"
down_revision: str | Sequence[str] | None = "22fef1640203"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        "rentals",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("user_id", sa.UUID(), nullable=False),
        sa.Column("rented_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("returned_at", sa.DateTime(timezone=True), nullable=True),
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
        sa.CheckConstraint(
            "returned_at IS NULL OR returned_at >= rented_at",
            name=op.f("rentals_ck_rentals_returned_after_rented_check"),
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["app_users.id"],
            name=op.f("rentals_user_id_fkey"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("rentals_pkey")),
    )
    op.create_index(op.f("rentals_user_id_idx"), "rentals", ["user_id"], unique=False)
    op.create_index(
        "uq_rentals_active_user",
        "rentals",
        ["user_id"],
        unique=True,
        postgresql_where=sa.text("returned_at IS NULL"),
        sqlite_where=sa.text("returned_at IS NULL"),
    )
    op.create_table(
        "rental_items",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("rental_id", sa.UUID(), nullable=False),
        sa.Column("copy_id", sa.UUID(), nullable=False),
        sa.ForeignKeyConstraint(
            ["copy_id"],
            ["movie_copies.id"],
            name=op.f("rental_items_copy_id_fkey"),
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["rental_id"],
            ["rentals.id"],
            name=op.f("rental_items_rental_id_fkey"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("rental_items_pkey")),
        sa.UniqueConstraint("rental_id", "copy_id", name="uq_rental_items_rental_copy"),
    )
    op.create_index(
        op.f("rental_items_copy_id_idx"), "rental_items", ["copy_id"], unique=False
    )
    op.create_index(
        op.f("rental_items_rental_id_idx"), "rental_items", ["rental_id"], unique=False
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index(op.f("rental_items_rental_id_idx"), table_name="rental_items")
    op.drop_index(op.f("rental_items_copy_id_idx"), table_name="rental_items")
    op.drop_table("rental_items")
    op.drop_index(
        "uq_rentals_active_user",
        table_name="rentals",
        postgresql_where=sa.text("returned_at IS NULL"),
        sqlite_where=sa.text("returned_at IS NULL"),
    )
    op.drop_index(op.f("rentals_user_id_idx"), table_name="rentals")
    op.drop_table("rentals")
