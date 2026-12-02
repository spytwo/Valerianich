from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.api.dependencies import CurrentUser, DatabaseSession
from app.models.conversation_member import ConversationMember
from app.models.message import Message
from app.schemas.message import MessageRead

router = APIRouter(
    prefix="/api/messages",
    tags=["messages"],
)


@router.get("/", response_model=list[MessageRead])
async def get_messages(
    session: DatabaseSession,
    current_user: CurrentUser,
):
    statement = select(ConversationMember.conversation_id).where(
        ConversationMember.user_id == current_user.id
    )

    conversation_id = await session.scalar(statement)

    if conversation_id is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found",
        )

    statement = (
        select(Message)
        .where(Message.conversation_id == conversation_id)
        .order_by(Message.created_at, Message.id)
    )

    result = await session.scalars(statement)

    return result.all()
