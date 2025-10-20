from sqlmodel import Field, Relationship, SQLModel
from typing import List, Optional
from datetime import datetime
from uuid import uuid4

class Dataset(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    name: str = Field(index=True)
    source_url: str
    max_depth: int = Field(default=2)
    status: str = Field(default="pending", index=True)
    chunk_count: Optional[int] = None
    last_error: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    conversations: List["Conversation"] = Relationship(back_populates="dataset")


class Conversation(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    dataset_id: str = Field(foreign_key="dataset.id")
    title: str
    created_at: datetime = Field(default_factory=datetime.utcnow, index=True)

    dataset: Optional["Dataset"] = Relationship(back_populates="conversations")
    messages: List["Message"] = Relationship(back_populates="conversation")


class Message(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    conversation_id: str = Field(foreign_key="conversation.id", index=True)
    role: str
    content: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    citations: Optional[str] = None

    conversation: Optional["Conversation"] = Relationship(back_populates="messages")