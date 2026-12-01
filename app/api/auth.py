from fastapi import APIRouter, HTTPException, Request, status
from sqlalchemy import select

from app.api.dependencies import CurrentUser, DatabaseSession
from app.core.security import verify_password
from app.models.user import User
from app.schemas.auth import LoginRequest

router = APIRouter(
    prefix="/api/auth",
    tags=["auth"],
)


@router.post("/login")
async def login(
    data: LoginRequest,
    request: Request,
    session: DatabaseSession,
):
    statement = select(User).where(
        User.username == data.username,
        User.is_active.is_(True),
    )

    user = await session.scalar(statement)

    if user is None or not verify_password(
        data.password,
        user.password_hash,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
        )

    request.session.clear()
    request.session["user_id"] = user.id

    return {
        "message": "Login successful",
        "user": {
            "id": user.id,
            "username": user.username,
            "display_name": user.display_name,
        },
    }


@router.post("/logout")
async def logout(request: Request):
    request.session.clear()

    return {
        "message": "Logout successful",
    }


@router.get("/me")
async def get_current_user(user: CurrentUser):
    return {
        "id": user.id,
        "username": user.username,
        "display_name": user.display_name,
    }
