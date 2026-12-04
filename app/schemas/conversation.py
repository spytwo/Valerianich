from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ConversationUserRead(BaseModel):
    id: int
    username: str
    display_name: str

    model_config = ConfigDict(from_attributes=True)


class ConversationLastMessageRead(BaseModel):
    text: str
    sender_id: int
    created_at: datetime


class ConversationRead(BaseModel):
    id: int
    type: str
    created_at: datetime
    other_user: ConversationUserRead
    last_message: ConversationLastMessageRead | None = None
