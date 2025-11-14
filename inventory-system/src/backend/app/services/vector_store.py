# Vector Store Abstraction and File-based Implementation
from __future__ import annotations
from typing import List, Dict, Any, Tuple
import os
import json
import numpy as np
from ..utils.logging_config import logger

class VectorStore:
    """Abstract interface for a simple vector store.
    Provides common operations used by RAG service.
    """
    def load(self) -> Tuple[np.ndarray, List[Dict[str, Any]], List[str]]:
        raise NotImplementedError

    def save(self, embeddings: np.ndarray, metadatas: List[Dict[str, Any]], texts: List[str]) -> None:
        raise NotImplementedError

    def ensure_dir(self) -> None:
        raise NotImplementedError

    # Advanced operations for Phase Two
    def add_item(self, embedding: np.ndarray, metadata: Dict[str, Any], text: str) -> None:
        raise NotImplementedError

    def query(self, embedding: np.ndarray, top_k: int) -> List[Dict[str, Any]]:
        """Return a list of {text, metadata, score} sorted by similarity desc."""
        raise NotImplementedError

    def delete_product_row(self, product_id: str) -> None:
        """Delete entries corresponding to product row embedding."""
        raise NotImplementedError

class FileVectorStore(VectorStore):
    def __init__(self, base_dir: str | None = None, embedding_dim: int = 384) -> None:
        if base_dir is None:
            base_dir = os.path.join(os.getcwd(), 'vector_store')
        self.base_dir = base_dir
        self.emb_path = os.path.join(self.base_dir, 'embeddings.npy')
        self.meta_path = os.path.join(self.base_dir, 'metadatas.json')
        self.text_path = os.path.join(self.base_dir, 'texts.json')
        self.embedding_dim = embedding_dim
        self.ensure_dir()

    def ensure_dir(self) -> None:
        os.makedirs(self.base_dir, exist_ok=True)

    def load(self) -> Tuple[np.ndarray, List[Dict[str, Any]], List[str]]:
        if os.path.exists(self.emb_path):
            embeddings = np.load(self.emb_path)
        else:
            embeddings = np.zeros((0, self.embedding_dim), dtype=np.float32)
        if os.path.exists(self.meta_path):
            with open(self.meta_path, 'r', encoding='utf-8') as f:
                metadatas = json.load(f)
        else:
            metadatas = []
        if os.path.exists(self.text_path):
            with open(self.text_path, 'r', encoding='utf-8') as f:
                texts = json.load(f)
        else:
            texts = []
        return embeddings, metadatas, texts

    def save(self, embeddings: np.ndarray, metadatas: List[Dict[str, Any]], texts: List[str]) -> None:
        np.save(self.emb_path, embeddings)
        with open(self.meta_path, 'w', encoding='utf-8') as f:
            json.dump(metadatas, f)
        with open(self.text_path, 'w', encoding='utf-8') as f:
            json.dump(texts, f)

    def add_item(self, embedding: np.ndarray, metadata: Dict[str, Any], text: str) -> None:
        emb_matrix, metadatas, texts = self.load()
        vec = embedding.astype(np.float32)
        # Ensure shape (1, D)
        if vec.ndim == 1:
            vec = vec.reshape(1, -1)
        if emb_matrix.size == 0:
            emb_matrix = vec
        else:
            emb_matrix = np.vstack([emb_matrix, vec])
        metadatas.append(metadata)
        texts.append(text)
        self.save(emb_matrix, metadatas, texts)

    def query(self, embedding: np.ndarray, top_k: int) -> List[Dict[str, Any]]:
        emb_matrix, metadatas, texts = self.load()
        if emb_matrix.size == 0:
            return []
        qvec = embedding
        # Ensure shape (1, D)
        if qvec.ndim == 1:
            qvec = qvec.reshape(1, -1)
        sims = emb_matrix @ qvec.T
        sims = sims.reshape(-1)
        idxs = np.argsort(-sims)[:top_k]
        results = []
        for i in idxs:
            results.append({
                "text": texts[i],
                "metadata": metadatas[i],
                "score": float(sims[i]),
            })
        return results

    def delete_product_row(self, product_id: str) -> None:
        emb_matrix, metadatas, texts = self.load()
        if emb_matrix.size == 0:
            return
        keep_idxs = []
        for i, md in enumerate(metadatas):
            if not (md.get('product_id') == product_id and md.get('source') == 'product_row'):
                keep_idxs.append(i)
        new_emb = emb_matrix[keep_idxs] if keep_idxs else np.zeros((0, self.embedding_dim), dtype=np.float32)
        new_meta = [metadatas[i] for i in keep_idxs]
        new_texts = [texts[i] for i in keep_idxs]
        self.save(new_emb, new_meta, new_texts)

# PgVector implementation
class PgVectorVectorStore(VectorStore):
    def __init__(self, db_url: str, table_name: str, embedding_dim: int = 384) -> None:
        from sqlalchemy import create_engine, text
        self.embedding_dim = embedding_dim
        self.table = table_name
        self.engine = create_engine(db_url, future=True)
        # Ensure extension and table
        with self.engine.connect() as conn:
            conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
            conn.execute(text(f"""
                CREATE TABLE IF NOT EXISTS {self.table} (
                    id BIGSERIAL PRIMARY KEY,
                    embedding VECTOR({self.embedding_dim}),
                    metadata JSONB,
                    text TEXT
                )
            """))
            # Optional: create an IVFFlat index for cosine distance
            try:
                conn.execute(text(f"CREATE INDEX IF NOT EXISTS {self.table}_ivfflat_cos ON {self.table} USING ivfflat (embedding vector_cosine_ops)"))
            except Exception as e:
                logger.warning(f"PgVector index creation skipped/failed: {e}")
            conn.commit()

    def ensure_dir(self) -> None:
        # Not applicable for DB provider
        pass

    def load(self) -> Tuple[np.ndarray, List[Dict[str, Any]], List[str]]:
        # Return a dummy embedding to signal non-empty store without loading all vectors
        from sqlalchemy import text
        with self.engine.connect() as conn:
            res = conn.execute(text(f"SELECT COUNT(*) FROM {self.table}"))
            count = res.scalar() or 0
        if count == 0:
            return np.zeros((0, self.embedding_dim), dtype=np.float32), [], []
        else:
            return np.zeros((1, self.embedding_dim), dtype=np.float32), [], []

    def save(self, embeddings: np.ndarray, metadatas: List[Dict[str, Any]], texts: List[str]) -> None:
        # Bulk save: append items row by row
        for i in range(len(texts)):
            self.add_item(embeddings[i], metadatas[i], texts[i])

    def _vec_to_literal(self, vec: np.ndarray) -> str:
        # Flatten to 1D for pgvector literal
        flat = vec.ravel().tolist()
        return '[' + ','.join(map(lambda x: str(float(x)), flat)) + ']'

    def add_item(self, embedding: np.ndarray, metadata: Dict[str, Any], text: str) -> None:
        from sqlalchemy import text as sql_text
        vec_lit = self._vec_to_literal(embedding)
        md_json = json.dumps(metadata)
        with self.engine.connect() as conn:
            conn.execute(sql_text(f"INSERT INTO {self.table} (embedding, metadata, text) VALUES (:vec::vector, :md::jsonb, :txt)"),
                         {"vec": vec_lit, "md": md_json, "txt": text})
            conn.commit()

    def query(self, embedding: np.ndarray, top_k: int) -> List[Dict[str, Any]]:
        from sqlalchemy import text as sql_text
        vec_lit = self._vec_to_literal(embedding)
        with self.engine.connect() as conn:
            # ORDER BY cosine distance (lower is better). Similarity = 1 - distance.
            res = conn.execute(sql_text(f"SELECT text, metadata, (1 - (embedding <#> :q::vector)) AS score FROM {self.table} ORDER BY embedding <#> :q::vector ASC LIMIT :k"),
                               {"q": vec_lit, "k": top_k})
            rows = res.fetchall()
        results = []
        for r in rows:
            results.append({
                "text": r[0],
                "metadata": r[1],
                "score": float(r[2])
            })
        return results

    def delete_product_row(self, product_id: str) -> None:
        from sqlalchemy import text as sql_text
        with self.engine.connect() as conn:
            conn.execute(sql_text(f"DELETE FROM {self.table} WHERE metadata->>'product_id' = :pid AND metadata->>'source' = 'product_row'"),
                         {"pid": product_id})
            conn.commit()

# Factory to obtain current vector store based on settings
try:
    from config import settings
    def get_vector_store() -> VectorStore:
        provider = getattr(settings, 'vector_store_provider', 'file')
        if provider == 'file':
            return FileVectorStore(embedding_dim=getattr(settings, 'embedding_dim', 384))
        if provider == 'pgvector':
            try:
                return PgVectorVectorStore(
                    db_url=getattr(settings, 'vector_store_pg_url'),
                    table_name=getattr(settings, 'vector_store_pg_table'),
                    embedding_dim=getattr(settings, 'embedding_dim', 384)
                )
            except Exception as e:
                logger.warning(f"PgVector initialization failed ({e}); falling back to FileVectorStore")
                return FileVectorStore(embedding_dim=getattr(settings, 'embedding_dim', 384))
        logger.warning(f"Unknown vector_store_provider '{provider}', defaulting to file")
        return FileVectorStore(embedding_dim=getattr(settings, 'embedding_dim', 384))
except Exception:
    # Fallback when settings import path differs (tests)
    def get_vector_store() -> VectorStore:
        return FileVectorStore()