import asyncio
from getpass import getpass

from pydantic import ValidationError
from sqlalchemy import select

from app.core.security import hash_password
from app.db.session import async_session_factory, engine
from app.models.user import User
from app.schemas.user import UserCreate


async def create_user():
    try:
        username = input("Username: ").strip()
        display_name = input("Display name: ").strip()
        password = getpass("Password: ")
        password_confirm = getpass("Confirm password: ")

        if password != password_confirm:
            print("Passwords do not match.")
            return

        user_data = UserCreate(
            username=username,
            display_name=display_name,
            password=password,
        )

        async with async_session_factory() as session:
            statement = select(User).where(User.username == user_data.username)
            existing_user = await session.scalar(statement)

            if existing_user:
                print("User with this username already exists.")
                return

            user = User(
                username=user_data.username,
                display_name=user_data.display_name,
                password_hash=hash_password(user_data.password),
            )

            session.add(user)
            await session.commit()

            print(f"User '{user.username}' created successfully.")

    except ValidationError as error:
        print("Invalid user data:")
        print(error)

    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(create_user())
