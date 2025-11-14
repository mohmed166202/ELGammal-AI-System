import os
import io
import json
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import numpy as np

# --- Simple in-memory Vector Store used for tests ---
class InMemoryVectorStore:
    def __init__(self, embedding_dim: int = 16):
        self.embedding_dim = embedding_dim
        self.items = []  # list of dict: {"vec": np.ndarray, "metadata": dict, "text": str}

    def ensure_dir(self):
        return None

    def load(self):
        if not self.items:
            return np.zeros((0, self.embedding_dim), dtype=np.float32), [], []
        embs = np.vstack([x["vec"].reshape(1, -1) for x in self.items])
        metas = [x["metadata"] for x in self.items]
        texts = [x["text"] for x in self.items]
        return embs, metas, texts

    def save(self, embeddings, metadatas, texts):
        self.items = []
        for i in range(len(texts)):
            self.add_item(embeddings[i], metadatas[i], texts[i])

    def add_item(self, embedding, metadata, text):
        vec = embedding.astype(np.float32)
        if vec.ndim == 1:
            vec = vec.reshape(1, -1)
        self.items.append({"vec": vec.squeeze(0), "metadata": dict(metadata or {}), "text": text})

    def query(self, embedding, top_k: int):
        if not self.items:
            return []
        q = embedding
        if q.ndim == 1:
            q = q.reshape(1, -1)
        q = q.squeeze(0)
        scores = []
        for it in self.items:
            scores.append(float(np.dot(it["vec"], q)))
        idxs = np.argsort(-np.array(scores))[:top_k]
        res = []
        for i in idxs:
            it = self.items[i]
            res.append({
                "text": it["text"],
                "metadata": it["metadata"],
                "score": float(scores[i])
            })
        return res

    def delete_product_row(self, product_id: str):
        self.items = [it for it in self.items if not (it["metadata"].get("product_id") == product_id and it["metadata"].get("source") == "product_row")]


# --- Fake embedding model ---
class FakeModel:
    def __init__(self, dim: int = 16):
        self.dim = dim

    def encode(self, texts, convert_to_numpy=True, normalize_embeddings=True):
        if isinstance(texts, str):
            texts = [texts]
        vecs = []
        for t in texts:
            # Deterministic pseudo-embedding based on hash
            h = abs(hash(t))
            base = np.array([((h >> (i % 32)) & 0xFF) / 255.0 for i in range(self.dim)], dtype=np.float32)
            if normalize_embeddings:
                n = np.linalg.norm(base)
                if n > 0:
                    base = base / n
            vecs.append(base)
        arr = np.vstack(vecs)
        return arr


@pytest.fixture()
def test_app(monkeypatch):
    # 1) Patch DB engine to SQLite in-memory BEFORE importing main
    import app.database.connection as conn
    engine = create_engine("sqlite+pysqlite:///:memory:", connect_args={"check_same_thread": False})
    conn.engine = engine
    conn.SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base = conn.Base

    # 2) Import models to register with Base and create tables
    from app.models import product as product_model
    from app.models import rag as rag_model  # Document, Chunk
    Base.metadata.create_all(bind=engine)

    # 3) Patch vector store factory to use in-memory impl per-test
    store = InMemoryVectorStore()
    import app.services.vector_store as vs
    monkeypatch.setattr(vs, "get_vector_store", lambda: store)

    # 4) Patch RAG model loader to fake
    import app.services.rag_service as rag
    monkeypatch.setattr(rag, "get_model", lambda: FakeModel())

    # 5) Patch ensure_schema to no-op (MySQL-specific) before startup
    import app.main as main
    monkeypatch.setattr(main, "ensure_schema", lambda: None)

    client = TestClient(main.app)
    return client, store


def _insert_product(SessionLocal, name="Gamma PT", qty=5, place="Shop 4", user_price=100):
    from app.models.product import Product
    db = SessionLocal()
    try:
        p = Product(
            Name=name,
            Description="Test product",
            Place=place,
            Image_URL=None,
            DataSheet_URL=None,
            Shop_4_Qty=qty,
            Store_1_Qty=0,
            Total_Qty=qty,
            Current_QTY_Price=90,
            Current_User_Price=user_price,
            Category="Testing",
            Status="Active",
        )
        db.add(p)
        db.commit()
    finally:
        db.close()


# 1) Ingest: plain text file
def test_ingest_plain_text(test_app):
    client, store = test_app
    files = {"files": ("notes.txt", io.BytesIO(b"hello world chunk one\nchunk two"), "text/plain")}
    r = client.post("/api/ai/ingest", files=files)
    assert r.status_code == 200
    data = r.json()
    assert data["message"] == "Ingestion complete"
    assert "stored" in data and "notes.txt" in data["stored"]
    # chunks should have been embedded into store
    embs, _, _ = store.load()
    assert embs.shape[0] > 0


# 2) Ask with no docs -> explicit message
def test_query_no_docs_returns_message(monkeypatch):
    # Build a fresh client/store
    import app.database.connection as conn
    engine = create_engine("sqlite+pysqlite:///:memory:", connect_args={"check_same_thread": False})
    conn.engine = engine
    conn.SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    from app.models import product as product_model, rag as rag_model
    conn.Base.metadata.create_all(bind=engine)
    store = InMemoryVectorStore()
    import app.services.vector_store as vs
    monkeypatch.setattr(vs, "get_vector_store", lambda: store)
    import app.services.rag_service as rag
    monkeypatch.setattr(rag, "get_model", lambda: FakeModel())
    import app.main as main
    monkeypatch.setattr(main, "ensure_schema", lambda: None)
    client = TestClient(main.app)

    r = client.post("/api/ai/ask", json={"query": "anything"})
    assert r.status_code == 200
    data = r.json()
    assert data["answer"].startswith("No documents ingested yet")
    assert data["contexts"] == []


# 3) Ask with docs and explicit top_k
def test_query_with_docs_and_topk(test_app):
    client, store = test_app
    # Ingest text
    files = {"files": ("doc.txt", io.BytesIO(b"alpha beta gamma\nsecond line"), "text/plain")}
    client.post("/api/ai/ingest", files=files)
    r = client.post("/api/ai/ask", json={"query": "gamma", "top_k": 1})
    assert r.status_code == 200
    data = r.json()
    assert "used_top_k" in data and data["used_top_k"] == 1
    assert isinstance(data.get("contexts"), list)
    assert len(data["contexts"]) <= 1


# 4) Product facts influence answer
def test_product_facts_in_answer(test_app):
    client, store = test_app
    # Insert a product and ask
    import app.database.connection as conn
    _insert_product(conn.SessionLocal, name="Gamma-PT", qty=3, place="Main Store", user_price=150)
    r = client.post("/api/ai/ask", json={"query": "Do you have gamma-pt available?"})
    assert r.status_code == 200
    ans = r.json().get("answer", "")
    # Should mention availability or include a product facts line for Gamma-PT
    assert "Gamma-PT" in ans or any("Gamma-PT" in line for line in r.json().get("product_facts", []))


# 5) Reindex endpoint indexes products into store
def test_reindex_products(test_app):
    client, store = test_app
    import app.database.connection as conn
    _insert_product(conn.SessionLocal, name="Gamma A", qty=2)
    _insert_product(conn.SessionLocal, name="Gamma B", qty=0)
    r = client.post("/api/ai/reindex")
    assert r.status_code == 200
    data = r.json()
    assert data.get("status") == "ok"
    assert data.get("products_indexed", 0) >= 2


# 6) LLM generation enabled: answer comes from LLM mock when contexts exist
def test_llm_generation_enabled(monkeypatch):
    # Fresh app with store and fake model
    import app.database.connection as conn
    engine = create_engine("sqlite+pysqlite:///:memory:", connect_args={"check_same_thread": False})
    conn.engine = engine
    conn.SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    from app.models import product as product_model, rag as rag_model
    conn.Base.metadata.create_all(bind=engine)
    store = InMemoryVectorStore()
    import app.services.vector_store as vs
    monkeypatch.setattr(vs, "get_vector_store", lambda: store)
    import app.services.rag_service as rag
    monkeypatch.setattr(rag, "get_model", lambda: FakeModel())
    # Enable generation
    import app.services.llm_gateway as llm
    monkeypatch.setattr(llm, "generate", lambda **kwargs: {"response": "MOCK_LLM", "model": "mock-llm"})
    import config as cfg
    cfg.settings.ai_enable_generation = True
    import app.main as main
    monkeypatch.setattr(main, "ensure_schema", lambda: None)
    client = TestClient(main.app)

    # Ingest so /ask has contexts
    files = {"files": ("doc.txt", io.BytesIO(b"some context here"), "text/plain")}
    client.post("/api/ai/ingest", files=files)
    r = client.post("/api/ai/ask", json={"query": "use the context"})
    assert r.status_code == 200
    data = r.json()
    assert data.get("answer") == "MOCK_LLM"
    assert data.get("model") == "mock-llm"


# 7) Ingest PDF (mock extraction)
def test_ingest_pdf_with_mock_extraction(test_app, monkeypatch):
    client, store = test_app
    import app.services.rag_service as rag
    monkeypatch.setattr(rag, "extract_text_from_pdf_bytes", lambda b: "extracted text from pdf")
    files = {"files": ("manual.pdf", io.BytesIO(b"%PDF-1.4"), "application/pdf")}
    r = client.post("/api/ai/ingest", files=files)
    assert r.status_code == 200
    data = r.json()
    assert "manual.pdf" in data.get("stored", [])


# 8) Search endpoint returns stubbed data
def test_search_endpoint(test_app):
    client, _ = test_app
    r = client.post("/api/ai/search", json={"query": "datasheet"})
    assert r.status_code == 200
    data = r.json()
    assert "source_url" in data and data["filename"] and data["text"].startswith("Extracted content")


# 9) Save datasheet returns saved status
def test_save_datasheet_endpoint(test_app):
    client, _ = test_app
    payload = {"name": "Gamma-PT", "url": "http://example.com/ds.pdf"}
    r = client.post("/api/ai/save-datasheet", json=payload)
    assert r.status_code == 200
    data = r.json()
    assert data.get("status") == "saved"
    assert data.get("payload", {}).get("name") == "Gamma-PT"