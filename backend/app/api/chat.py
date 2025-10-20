from __future__ import annotations

from fastapi import APIRouter, HTTPException

from backend.app.schemas import ChatRequest, ChatResponse
from backend.app.services.chat import ChatError, get_conversation_messages, process_chat


router = APIRouter(tags=["chat"])


@router.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest) -> ChatResponse:
    try:
        result = process_chat(request.dataset_id, request.conversation_id, request.message)
        return ChatResponse(**result)
    except ChatError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/conversations/{conversation_id}/messages")
def conversation_messages(conversation_id: str):
    try:
        return get_conversation_messages(conversation_id)
    except ChatError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
