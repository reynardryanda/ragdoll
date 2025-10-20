from __future__ import annotations

from fastapi import APIRouter, HTTPException
from sqlmodel import Session, select

from backend.app.db.session import engine
from backend.app.models import Dataset
from backend.app.schemas import DatasetCreate, DatasetRead
from backend.app.services.ingestion import enqueue_ingestion


router = APIRouter(prefix="/datasets", tags=["datasets"])


@router.get("/", response_model=list[DatasetRead])
def list_datasets() -> list[Dataset]:
    with Session(engine) as session:
        datasets = session.exec(select(Dataset).order_by(Dataset.created_at.desc())).all()
        return datasets


@router.get("/{dataset_id}", response_model=DatasetRead)
def get_dataset(dataset_id: str) -> Dataset:
    with Session(engine) as session:
        dataset = session.get(Dataset, dataset_id)
        if not dataset:
            raise HTTPException(status_code=404, detail="Dataset not found")
        return dataset


@router.post("/", response_model=DatasetRead, status_code=201)
async def create_dataset(payload: DatasetCreate) -> Dataset:
    with Session(engine) as session:
        dataset = Dataset(
            name=payload.name,
            source_url=payload.source_url,
            max_depth=payload.max_depth,
        )
        session.add(dataset)
        session.commit()
        session.refresh(dataset)

    await enqueue_ingestion(dataset.id)
    return dataset


@router.post("/{dataset_id}/retry", response_model=DatasetRead)
async def retry_dataset(dataset_id: str) -> Dataset:
    with Session(engine) as session:
        dataset = session.get(Dataset, dataset_id)
        if not dataset:
            raise HTTPException(status_code=404, detail="Dataset not found")
        dataset.status = "pending"
        dataset.last_error = None
        session.add(dataset)
        session.commit()
        session.refresh(dataset)

    await enqueue_ingestion(dataset.id)
    return dataset
