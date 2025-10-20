from __future__ import annotations

from fastapi import APIRouter

from backend.app.services.chat import list_conversations


router = APIRouter(prefix="/conversations", tags=["conversations"])


@router.get("/")
def conversations(dataset_id: str):
    return list_conversations(dataset_id)
