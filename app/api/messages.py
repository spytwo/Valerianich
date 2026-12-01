from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.api.dependencies import CurrentUser, DatabaseSession
from app.models.conversation_member import ConversationMember
from app.models.message import Message
from app.schemas.message import MessageCreate, MessageRead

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


@router.post("/", response_model=MessageRead, status_code=status.HTTP_201_CREATED)
async def create_message(
    data: MessageCreate,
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

    message = Message(
        conversation_id=conversation_id,
        sender_id=current_user.id,
        text=data.text,
    )

    session.add(message)
    await session.commit()
    await session.refresh(message)

    return message
