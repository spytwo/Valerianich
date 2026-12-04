import argparse
import asyncio

from sqlalchemy import select
from sqlalchemy.orm import aliased

from app.db.session import async_session_factory, engine
from app.models.conversation import Conversation
from app.models.conversation_member import ConversationMember
from app.models.user import User


async def create_conversation(user1_id: int, user2_id: int):
    if user1_id == user2_id:
        print("Error: users must have different IDs.")
        return

    async with async_session_factory() as session:
        user1 = await session.get(User, user1_id)
        user2 = await session.get(User, user2_id)

        if user1 is None or user2 is None:
            print("Error: one or both users do not exist.")
            return

        if not user1.is_active or not user2.is_active:
            print("Error: both users must be active.")
            return

        member1 = aliased(ConversationMember)
        member2 = aliased(ConversationMember)

        statement = (
            select(Conversation.id)
            .join(
                member1,
                member1.conversation_id == Conversation.id,
            )
            .join(
                member2,
                member2.conversation_id == Conversation.id,
            )
            .where(
                Conversation.type == "direct",
                member1.user_id == user1_id,
                member2.user_id == user2_id,
            )
        )

        existing_id = await session.scalar(statement)

        if existing_id is not None:
            print(f"Conversation already exists: {existing_id}")
            return

        conversation = Conversation(type="direct")
        session.add(conversation)

        await session.flush()

        members = [
            ConversationMember(
                conversation_id=conversation.id,
                user_id=user1_id,
            ),
            ConversationMember(
                conversation_id=conversation.id,
                user_id=user2_id,
            ),
        ]

        session.add_all(members)
        await session.commit()

        print(f"Conversation created successfully: {conversation.id}")
        print(f"Members: {user1_id}, {user2_id}")


async def main():
    parser = argparse.ArgumentParser(
        description="Create a direct conversation between two users."
    )

    parser.add_argument("user1_id", type=int, help="First user ID")
    parser.add_argument("user2_id", type=int, help="Second user ID")

    args = parser.parse_args()

    try:
        await create_conversation(args.user1_id, args.user2_id)
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
