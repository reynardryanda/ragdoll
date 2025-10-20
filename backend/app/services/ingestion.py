from __future__ import annotations

import asyncio
import logging
import shutil
from datetime import datetime
from functools import partial
from typing import Dict, List
from urllib.parse import urlparse
from uuid import uuid4

from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_chroma import Chroma
from langchain_community.document_loaders import RecursiveUrlLoader, UnstructuredURLLoader
from langchain_ollama import OllamaEmbeddings
from sqlmodel import Session

from backend.app.core.config import get_settings
from backend.app.db.session import engine
from backend.app.models import Dataset


logger = logging.getLogger(__name__)
settings = get_settings()
INGESTION_TASKS: Dict[str, asyncio.Task] = {}


async def enqueue_ingestion(dataset_id: str) -> None:
    """Schedule ingestion in the background if not already running."""
    if dataset_id in INGESTION_TASKS:
        return

    loop = asyncio.get_running_loop()
    task = loop.create_task(_ingest_async(dataset_id))
    INGESTION_TASKS[dataset_id] = task
    task.add_done_callback(lambda t: INGESTION_TASKS.pop(dataset_id, None))


async def _ingest_async(dataset_id: str) -> None:
    """Run the ingestion workflow on a worker thread."""
    loop = asyncio.get_running_loop()
    await loop.run_in_executor(None, partial(_ingest_sync, dataset_id))


def _ingest_sync(dataset_id: str) -> None:
    """Synchronous ingestion pipeline executed in a worker thread."""
    dataset = _get_dataset(dataset_id)
    if dataset is None:
        logger.error("Dataset %s not found; skipping ingestion.", dataset_id)
        return

    _set_dataset_status(dataset_id, status="in_progress", last_error=None)

    try:
        logger.info("Starting ingestion for dataset %s (%s)", dataset_id, dataset.source_url)
        docs = _crawl(dataset.source_url, dataset.max_depth)
        filtered_docs = _filter_docs(docs, dataset.source_url)

        if not filtered_docs:
            raise RuntimeError("No documents were discovered under the provided URL.")

        logger.info("Discovered %s filtered documents for dataset %s", len(filtered_docs), dataset_id)
        urls = [doc.metadata["source"] for doc in filtered_docs]
        loader = UnstructuredURLLoader(urls=urls)
        loaded_docs = loader.load()

        splitter = RecursiveCharacterTextSplitter(
            chunk_size=settings.default_chunk_size,
            chunk_overlap=settings.default_chunk_overlap,
            separators=["\n", " "],
        )
        chunks = splitter.split_documents(loaded_docs)
        if not chunks:
            raise RuntimeError("Document splitting yielded zero chunks.")

        persist_dir = settings.chroma_dir / dataset_id
        if persist_dir.exists():
            shutil.rmtree(persist_dir)
        persist_dir.mkdir(parents=True, exist_ok=True)

        embeddings = OllamaEmbeddings(model=settings.embedding_model)
        vector_store = Chroma(
            collection_name=dataset_id,
            embedding_function=embeddings,
            persist_directory=str(persist_dir),
        )

        uuids = [str(uuid4()) for _ in range(len(chunks))]
        vector_store.add_documents(documents=chunks, ids=uuids)

        _update_dataset_metadata(dataset_id, status="completed", chunk_count=len(chunks))
        logger.info("Completed ingestion for dataset %s", dataset_id)
    except Exception as exc:  # noqa: BLE001
        logger.exception("Ingestion failed for dataset %s: %s", dataset_id, exc)
        _set_dataset_status(dataset_id, status="failed", last_error=str(exc))


def _get_dataset(dataset_id: str) -> Dataset | None:
    with Session(engine) as session:
        return session.get(Dataset, dataset_id)


def _set_dataset_status(dataset_id: str, *, status: str, last_error: str | None) -> None:
    with Session(engine) as session:
        dataset = session.get(Dataset, dataset_id)
        if not dataset:
            return
        dataset.status = status
        dataset.last_error = last_error
        dataset.updated_at = datetime.utcnow()
        session.add(dataset)
        session.commit()


def _update_dataset_metadata(dataset_id: str, *, status: str, chunk_count: int) -> None:
    with Session(engine) as session:
        dataset = session.get(Dataset, dataset_id)
        if not dataset:
            return
        dataset.status = status
        dataset.chunk_count = chunk_count
        dataset.last_error = None
        dataset.updated_at = datetime.utcnow()
        session.add(dataset)
        session.commit()


def _crawl(url: str, max_depth: int):
    loader = RecursiveUrlLoader(url=url, max_depth=max_depth)
    return loader.load()


def _filter_docs(docs, root_url: str):
    root_path = urlparse(root_url).path.rstrip("/")
    root_domain = urlparse(root_url).netloc

    seen = set()
    filtered: List = []
    for doc in docs:
        source = doc.metadata.get("source", "")
        if not source or source in seen:
            continue
        parsed = urlparse(source)
        if parsed.netloc != root_domain:
            continue
        if root_path and not parsed.path.startswith(root_path):
            continue
        seen.add(source)
        filtered.append(doc)
    return filtered
