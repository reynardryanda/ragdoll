from __future__ import annotations

import json
import logging
from datetime import datetime
from typing import List, Tuple

from langchain.retrievers import ContextualCompressionRetriever
from langchain.retrievers.document_compressors import CrossEncoderReranker
from langchain.schema import AIMessage, HumanMessage, SystemMessage
from langchain_community.cross_encoders import HuggingFaceCrossEncoder
from langchain_chroma import Chroma
from langchain_ollama import ChatOllama, OllamaEmbeddings
from sqlmodel import Session, select

from backend.app.core.config import get_settings
from backend.app.db.session import engine
from backend.app.models import Conversation, Dataset, Message
from backend.app.schemas import MessageRead


logger = logging.getLogger(__name__)
settings = get_settings()


class ChatError(RuntimeError):
    """Raised when a chat request cannot be processed."""


def process_chat(dataset_id: str | None, conversation_id: str | None, prompt: str):
    """Generate an answer for the given dataset and conversation."""
    # with Session(engine) as session:
    #     dataset = _resolve_dataset(session, dataset_id, conversation_id)
    #     if dataset.status != "completed":
    #         raise ChatError("Dataset is not ready yet. Please wait for ingestion to finish.")

    #     conversation = _resolve_conversation(session, conversation_id, dataset.id, prompt)

    #     history = session.exec(
    #         select(Message)
    #         .where(Message.conversation_id == conversation.id)
    #         .order_by(Message.created_at)
    #     ).all()

    # retriever, used_reranker = _build_retriever(dataset.id)
    with Session(engine) as session:
        dataset = _resolve_dataset(session, dataset_id, conversation_id)
        dataset_id_str = dataset.id  # 👈 extract before closing session
        dataset_status = dataset.status

        if dataset_status != "completed":
            raise ChatError("Dataset is not ready yet. Please wait for ingestion to finish.")

        conversation = _resolve_conversation(session, conversation_id, dataset_id_str, prompt)

        history = session.exec(
            select(Message)
            .where(Message.conversation_id == conversation.id)
            .order_by(Message.created_at)
        ).all()

    # session closed here, but we now have safe primitives
    retriever, used_reranker = _build_retriever(dataset_id_str)
    docs = _retrieve_documents(retriever, prompt)
    citations = _build_citations(docs)
    context = "\n\n".join(doc.page_content for doc in docs)

    llm = ChatOllama(model=settings.llm_model)

    messages = [
        SystemMessage(
            content=(
                "You are an expert technical assistant. Use ONLY the provided context to answer. "
                "If the answer is not contained in the context, say you do not know."
            )
        )
    ]

    for item in history:
        if item.role == "user":
            messages.append(HumanMessage(content=item.content))
        else:
            messages.append(AIMessage(content=item.content))

    messages.append(
        HumanMessage(
            content=(
                f"Context:\n{context}\n\n"
                f"Question: {prompt}\n\n"
                "Answer clearly and concisely. Mention when the context is insufficient."
            )
        )
    )

    logger.debug(
        "Dispatching chat request for dataset %s (conversation %s); reranker=%s",
        dataset_id_str,
        conversation.id,
        used_reranker,
    )

    response = llm.invoke(messages)
    answer = response.content.strip()

    _store_messages(conversation.id, prompt, answer, citations)

    conversation_messages = _get_conversation_messages(conversation.id)
    return {
        "conversation_id": conversation.id,
        "conversation_title": conversation.title,
        "answer": answer,
        "citations": citations,
        "messages": conversation_messages,
    }


def list_conversations(dataset_id: str):
    with Session(engine) as session:
        conversations = session.exec(
            select(Conversation)
            .where(Conversation.dataset_id == dataset_id)
            .order_by(Conversation.created_at.desc())
        ).all()
        return [
            {
                "id": convo.id,
                "dataset_id": convo.dataset_id,
                "title": convo.title,
                "created_at": convo.created_at.isoformat(),
            }
            for convo in conversations
        ]


def get_conversation_messages(conversation_id: str):
    return _get_conversation_messages(conversation_id)


def _resolve_dataset(session: Session, dataset_id: str | None, conversation_id: str | None) -> Dataset:
    if dataset_id:
        dataset = session.get(Dataset, dataset_id)
    else:
        conversation = session.get(Conversation, conversation_id)
        dataset = session.get(Dataset, conversation.dataset_id) if conversation else None

    if dataset is None:
        raise ChatError("Dataset not found.")
    return dataset


def _resolve_conversation(session: Session, conversation_id: str | None, dataset_id: str, prompt: str) -> Conversation:
    if conversation_id:
        conversation = session.get(Conversation, conversation_id)
        if conversation is None:
            raise ChatError("Conversation not found.")
        if conversation.dataset_id != dataset_id:
            raise ChatError("Conversation does not belong to the specified dataset.")
        return conversation

    title = _generate_conversation_title(prompt)
    conversation = Conversation(dataset_id=dataset_id, title=title)
    session.add(conversation)
    session.commit()
    session.refresh(conversation)
    return conversation


def _build_retriever(dataset_id: str) -> Tuple[object, bool]:
    persist_dir = settings.chroma_dir / dataset_id
    embeddings = OllamaEmbeddings(model=settings.embedding_model)
    vector_store = Chroma(
        collection_name=dataset_id,
        embedding_function=embeddings,
        persist_directory=str(persist_dir),
    )
    base_retriever = vector_store.as_retriever(search_kwargs={"k": settings.retrieval_top_k})
    try:
        cross_encoder = HuggingFaceCrossEncoder(model_name=settings.reranker_model)
        compressor = CrossEncoderReranker(model=cross_encoder, top_n=settings.reranker_top_n)
        retriever = ContextualCompressionRetriever(base_retriever=base_retriever, base_compressor=compressor)
        return retriever, True
    except Exception as exc:  # noqa: BLE001
        logger.warning("Falling back to vector-store retriever: %s", exc)
        return base_retriever, False


def _retrieve_documents(retriever, prompt: str):
    if hasattr(retriever, "invoke"):
        return retriever.invoke(prompt)
    return retriever.get_relevant_documents(prompt)


def _build_citations(docs) -> List[dict]:
    citations: List[dict] = []
    for doc in docs:
        metadata = doc.metadata or {}
        snippet = doc.page_content[:280]
        citations.append(
            {
                "source": metadata.get("source") or metadata.get("url") or "unknown",
                "score": metadata.get("score") or metadata.get("similarity"),
                "snippet": snippet,
            }
        )
    return citations


def _store_messages(conversation_id: str, prompt: str, answer: str, citations: List[dict]) -> None:
    with Session(engine) as session:
        convo = session.get(Conversation, conversation_id)
        if not convo:
            raise ChatError("Conversation not found when storing messages.")

        now = datetime.utcnow()
        user_msg = Message(
            conversation_id=conversation_id,
            role="user",
            content=prompt,
            created_at=now,
        )
        assistant_msg = Message(
            conversation_id=conversation_id,
            role="assistant",
            content=answer,
            created_at=now,
            citations=json.dumps(citations),
        )
        session.add(user_msg)
        session.add(assistant_msg)
        session.commit()


def _get_conversation_messages(conversation_id: str) -> List[dict]:
    with Session(engine) as session:
        messages = session.exec(
            select(Message)
            .where(Message.conversation_id == conversation_id)
            .order_by(Message.created_at)
        ).all()

        response: List[MessageRead] = []
        for message in messages:
            citations = json.loads(message.citations) if message.citations else None
            response.append(
                MessageRead(
                    id=message.id,
                    role=message.role,
                    content=message.content,
                    created_at=message.created_at,
                    citations=citations,
                )
            )
        return response


def _generate_conversation_title(prompt: str) -> str:
    cleaned = " ".join(prompt.strip().split())
    if not cleaned:
        return "Conversation"
    if len(cleaned) <= 50:
        return cleaned
    return f"{cleaned[:47]}..."
