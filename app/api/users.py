from fastapi import APIRouter
from sqlalchemy import select

from app.api.dependencies import CurrentUser, DatabaseSession
from app.models.user import User
from app.schemas.user import UserRead

router = APIRouter(
    prefix="/api/users",
    tags=["users"],
)


@router.get("/", response_model=list[UserRead])
async def get_users(
    session: DatabaseSession,
    current_user: CurrentUser,
):
    statement = select(User).where(User.is_active.is_(True)).order_by(User.id)

    result = await session.scalars(statement)

    return result.all()
