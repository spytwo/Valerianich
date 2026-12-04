from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import aliased

from app.api.dependencies import CurrentUser, DatabaseSession
from app.models.conversation import Conversation
from app.models.conversation_member import ConversationMember
from app.models.message import Message
from app.models.user import User
from app.schemas.conversation import (
    ConversationLastMessageRead,
    ConversationRead,
)
from app.schemas.message import MessageRead

router = APIRouter(
    prefix="/api/conversations",
    tags=["conversations"],
)


@router.get("/", response_model=list[ConversationRead])
async def get_conversations(
    current_user: CurrentUser,
    session: DatabaseSession,
):
    current_member = aliased(ConversationMember)
    other_member = aliased(ConversationMember)
    other_user = aliased(User)
    last_message = aliased(Message)

    last_message_id = (
        select(Message.id)
        .where(Message.conversation_id == Conversation.id)
        .order_by(Message.created_at.desc(), Message.id.desc())
        .limit(1)
        .scalar_subquery()
    )

    statement = (
        select(
            Conversation,
            other_user,
            last_message,
        )
        .join(
            current_member,
            current_member.conversation_id == Conversation.id,
        )
        .join(
            other_member,
            other_member.conversation_id == Conversation.id,
        )
        .join(
            other_user,
            other_user.id == other_member.user_id,
        )
        .outerjoin(
            last_message,
            last_message.id == last_message_id,
        )
        .where(
            current_member.user_id == current_user.id,
            other_member.user_id != current_user.id,
            Conversation.type == "direct",
            other_user.is_active.is_(True),
        )
        .order_by(Conversation.id.desc())
    )

    result = await session.execute(statement)

    conversations = []

    for conversation, user, message in result:
        conversations.append(
            ConversationRead(
                id=conversation.id,
                type=conversation.type,
                created_at=conversation.created_at,
                other_user=user,
                last_message=(
                    ConversationLastMessageRead(
                        text=message.text,
                        sender_id=message.sender_id,
                        created_at=message.created_at,
                    )
                    if message is not None
                    else None
                ),
            )
        )

    return conversations


@router.get(
    "/{conversation_id}/messages",
    response_model=list[MessageRead],
)
async def get_conversation_messages(
    conversation_id: int,
    current_user: CurrentUser,
    session: DatabaseSession,
):
    statement = select(ConversationMember.id).where(
        ConversationMember.conversation_id == conversation_id,
        ConversationMember.user_id == current_user.id,
    )

    membership = await session.scalar(statement)

    if membership is None:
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
