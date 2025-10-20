from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field, model_validator


class DatasetCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    source_url: str = Field(..., max_length=500)
    max_depth: int = Field(default=2, ge=1, le=10)


class DatasetRead(BaseModel):
    id: str
    name: str
    source_url: str
    max_depth: int
    status: str
    chunk_count: Optional[int]
    last_error: Optional[str]
    created_at: datetime
    updated_at: datetime


class ConversationRead(BaseModel):
    id: str
    dataset_id: str
    title: str
    created_at: datetime


class MessageRead(BaseModel):
    id: str
    role: str
    content: str
    created_at: datetime
    citations: Optional[list[dict]] = None


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    dataset_id: Optional[str] = None
    conversation_id: Optional[str] = None

    @model_validator(mode="after")
    def validate_target(self) -> "ChatRequest":
        if not self.conversation_id and not self.dataset_id:
            raise ValueError("Either dataset_id or conversation_id must be provided.")
        return self


class ChatResponse(BaseModel):
    conversation_id: str
    conversation_title: str
    answer: str
    citations: List[dict]
    messages: List[MessageRead]
