# Backend-AI RAG Service

Run locally:

```bash
python -m venv .venv
. .venv/Scripts/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 9000
```

Endpoints (mocked for now):
- POST `/ai/ingest` multipart files
- POST `/ai/ask` { query }
- POST `/ai/search` { query }
- POST `/ai/save-datasheet` { product_id, source_url, filename, datasheet_text }

Next steps:
- Implement parsing, chunking (500–800 tokens), embeddings via sentence-transformers
- Store vectors in Chroma and metadata in MySQL
- Integrate with Ollama 3.1 8B through your existing FastAPI backend or direct HTTP


