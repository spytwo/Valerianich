import argparse
import asyncio

from sqlalchemy import delete, select
from sqlalchemy.orm import aliased

from app.db.session import async_session_factory, engine
from app.models.conversation import Conversation
from app.models.conversation_member import ConversationMember
from app.models.message import Message


async def delete_conversation(user1_id: int, user2_id: int):
    if user1_id == user2_id:
        print("Error: users must have different IDs.")
        return

    async with async_session_factory() as session:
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

        result = await session.scalars(statement)
        conversation_ids = result.all()

        if not conversation_ids:
            print("Error: conversation between these users was not found.")
            return

        if len(conversation_ids) > 1:
            print("Error: multiple conversations found. Nothing was deleted.")
            return

        conversation_id = conversation_ids[0]

        confirmation = input(
            f"Delete conversation {conversation_id} "
            f"between users {user1_id} and {user2_id}, "
            "including all messages? (yes/no): "
        )

        if confirmation.lower() != "yes":
            print("Deletion cancelled.")
            return

        await session.execute(
            delete(Message).where(
                Message.conversation_id == conversation_id,
            )
        )

        await session.execute(
            delete(ConversationMember).where(
                ConversationMember.conversation_id == conversation_id,
            )
        )

        await session.execute(
            delete(Conversation).where(
                Conversation.id == conversation_id,
            )
        )

        await session.commit()

        print(f"Conversation deleted successfully: {conversation_id}")
        print(f"Users: {user1_id}, {user2_id}")


async def main():
    parser = argparse.ArgumentParser(
        description="Delete a direct conversation between two users."
    )

    parser.add_argument("user1_id", type=int, help="First user ID")
    parser.add_argument("user2_id", type=int, help="Second user ID")

    args = parser.parse_args()

    try:
        await delete_conversation(args.user1_id, args.user2_id)
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
