import asyncio

from sqlalchemy import select

from app.db.session import async_session_factory, engine
from app.models.conversation import Conversation
from app.models.conversation_member import ConversationMember


async def create_conversation():
    async with async_session_factory() as session:
        statement = select(Conversation).where(
            Conversation.type == "direct",
        )
        conversation = await session.scalar(statement)

        if conversation is not None:
            print(f"Conversation already exists: {conversation.id}")
            return

        conversation = Conversation(type="direct")
        session.add(conversation)

        await session.flush()

        members = [
            ConversationMember(
                conversation_id=conversation.id,
                user_id=1,
            ),
            ConversationMember(
                conversation_id=conversation.id,
                user_id=2,
            ),
        ]

        session.add_all(members)
        await session.commit()

        print(f"Conversation created successfully: {conversation.id}")


if __name__ == "__main__":
    try:
        asyncio.run(create_conversation())
    finally:
        asyncio.run(engine.dispose())
