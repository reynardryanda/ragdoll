# RAG Documentation Assistant

Automated **RAG** Pipeline for Technical **Do**cumentation Retrieval using **LL**M (Ragdoll) is a full-stack documentation assistant that ingests website content, stores embeddings with Chroma, and serves a ChatGPT-style UI to query the ingested knowledge. The backend is powered by FastAPI + LangChain + Ollama, while the frontend uses Next.js with Material UI.

This project is currently in the prototype stage.

## Features

- Asynchronous dataset ingestion with crawl depth control.
- Status-aware dataset sidebar with retry support.
- Conversation management per dataset.
- Retriever → reranker → generator pipeline using Chroma, HuggingFace cross-encoder (optional), and Ollama chat models.
- Chat interface inspired by modern assistants, including citations linking back to source material.

## Prerequisites

- Python 3.11+
- Node.js 18+
- [Ollama](https://ollama.ai/) running locally
  - Pull the models referenced in `backend/app/core/config.py` (defaults: `ollama pull qwen3:1.7b` and `ollama pull nomic-embed-text:v1.5`).
- (Optional) HuggingFace account/login if you want the reranker model downloaded automatically.

## Backend setup

```bash
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Launch the API (hot reload optional)
uvicorn backend.app.main:app --reload
```

The API exposes routes under the `/api` prefix:

- `POST /api/datasets` – create a dataset ingestion job (url, depth, name)
- `POST /api/datasets/{id}/retry` – retry a failed dataset
- `GET /api/datasets` – list datasets with statuses
- `GET /api/conversations?dataset_id=...` – list conversations for a dataset
- `POST /api/chat` – submit a prompt (creates a conversation automatically on first question)
- `GET /api/conversations/{id}/messages` – retrieve conversation history

> ℹ️ The backend writes its SQLite state and Chroma collections under `backend/storage/`. Remove a dataset by deleting its directory and corresponding DB rows if needed.

## Frontend setup

```bash
cd frontend
npm install
npm run dev
```

By default the UI expects the backend at `http://localhost:8000/api`. Override it with an environment variable before running dev/build commands:

```bash
export NEXT_PUBLIC_API_BASE_URL="http://127.0.0.1:8000/api"
```

Then open http://localhost:3000 to access the chat experience.

## Usage tips

1. Click **Ingest** to seed a dataset. Provide the root URL, crawl depth, and a friendly name.
2. While ingestion runs, the dataset appears with a `Pending` or `Ingesting` badge. Completed datasets unlock selection.
3. Select a dataset, choose **New chat**, and ask your first question. The conversation title is auto-derived.
4. Answers include citations; click them to open the source documents in a new tab.

## Next steps / ideas

- [ ] Add authentication  
- [ ] Cache datasets already collected by other users  
- [ ] Differentiate chat sessions between users  
- [ ] Allow the use of LLMs from private sources (e.g., OpenAI)  
- [ ] Deploy on Vercel  
- [ ] Feature: Implement Auto-RAG for improved retrieval 

## Troubleshooting

- Ensure Ollama is running (`ollama serve`) before starting the API.
- If the reranker model cannot download (e.g., no network), the system falls back to vanilla vector search automatically.
- Re-run `npm install` after adjusting `frontend/package.json` dependencies.
