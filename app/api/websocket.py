import logging

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import ValidationError
from sqlalchemy import select

from app.api.connection_manager import manager
from app.api.dependencies import DatabaseSession
from app.models.conversation_member import ConversationMember
from app.models.message import Message
from app.models.user import User
from app.schemas.message import MessageCreate, MessageRead

logger = logging.getLogger(__name__)

router = APIRouter(tags=["websocket"])


@router.websocket("/ws/{conversation_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    conversation_id: int,
    db: DatabaseSession,
):
    cookie_session = websocket.scope.get("session", {})
    user_id = cookie_session.get("user_id")

    if user_id is None:
        await websocket.close(code=1008)
        return

    user = await db.get(User, user_id)

    if user is None or not user.is_active:
        await websocket.close(code=1008)
        return

    statement = select(ConversationMember.id).where(
        ConversationMember.conversation_id == conversation_id,
        ConversationMember.user_id == user.id,
    )

    membership = await db.scalar(statement)

    if membership is None:
        await websocket.close(code=1008)
        return

    statement = select(ConversationMember.user_id).where(
        ConversationMember.conversation_id == conversation_id,
        ConversationMember.user_id != user.id,
    )

    other_user_id = await db.scalar(statement)

    if other_user_id is None:
        await websocket.close(code=1008)
        return

    await manager.connect(conversation_id, user.id, websocket)

    logger.info(
        "WebSocket connected: user_id=%s, conversation_id=%s",
        user.id,
        conversation_id,
    )

    try:
        while True:
            try:
                data = await websocket.receive_json()
                payload = MessageCreate.model_validate(data)
            except (ValidationError, ValueError):
                await websocket.send_json(
                    {
                        "type": "error",
                        "detail": "Invalid message",
                    }
                )
                continue

            message = Message(
                conversation_id=conversation_id,
                sender_id=user.id,
                text=payload.text,
            )

            db.add(message)

            await db.commit()
            await db.refresh(message)

            message_data = MessageRead.model_validate(message).model_dump(mode="json")

            await manager.send_personal_message(
                message_data,
                conversation_id,
                other_user_id,
            )
            await manager.send_personal_message(
                message_data,
                conversation_id,
                user.id,
            )

    except WebSocketDisconnect:
        logger.info(
            "WebSocket disconnected: user_id=%s, conversation_id=%s",
            user.id,
            conversation_id,
        )

    finally:
        manager.disconnect(conversation_id, user.id, websocket)
