from typing import List, Dict, Any, Tuple
import os
import json
import numpy as np
import fitz  # PyMuPDF
from sentence_transformers import SentenceTransformer
from ..database.connection import SessionLocal
from ..models.rag import Document, Chunk
from ..models.product import Product

from .vector_store import get_vector_store

_model: SentenceTransformer | None = None

def get_model() -> SentenceTransformer:
    global _model
    if _model is None:
        _model = SentenceTransformer("all-MiniLM-L6-v2")
    return _model

def extract_text_from_pdf_bytes(data: bytes) -> str:
    doc = fitz.open(stream=data, filetype='pdf')
    texts: List[str] = []
    for page in doc:
        texts.append(page.get_text())
    return "\n".join(texts)

def split_into_chunks(text: str, max_chars: int = 2000, overlap: int = 200) -> List[str]:
    chunks: List[str] = []
    start = 0
    while start < len(text):
        end = min(start + max_chars, len(text))
        chunks.append(text[start:end])
        if end == len(text):
            break
        start = end - overlap
        if start < 0:
            start = 0
    return chunks

def ingest_files(files: List[Dict[str, Any]], product_id: str | None = None, source_url: str | None = None) -> Dict[str, Any]:
    db = SessionLocal()
    store = get_vector_store()
    try:
        stored: List[str] = []
        model = get_model()
        for f in files:
            filename = f["filename"]
            data = f["content"]
            text = extract_text_from_pdf_bytes(data) if filename.lower().endswith('.pdf') else data.decode('utf-8', errors='ignore')
            doc = Document(filename=filename, source_url=source_url, product_id=product_id, mime_type='application/pdf' if filename.lower().endswith('.pdf') else 'text/plain')
            db.add(doc)
            db.flush()
            chunks = split_into_chunks(text)
            for idx, chunk_text in enumerate(chunks):
                chunk = Chunk(document_id=doc.id, content=chunk_text, order_index=idx)
                db.add(chunk)
                # embed and append to provider-agnostic store
                vec = model.encode([chunk_text], convert_to_numpy=True, normalize_embeddings=True)
                metadata = {
                    "document_id": doc.id,
                    "filename": filename,
                    "product_id": product_id,
                    "order_index": idx,
                }
                store.add_item(vec, metadata, chunk_text)
            stored.append(filename)
        db.commit()
        return {"stored": stored}
    finally:
        db.close()

try:
    from config import settings
except Exception:
    class _S:
        rag_top_k = 4
    settings = _S()

def query_rag(query: str, top_k: int | None = None) -> Dict[str, Any]:
    store = get_vector_store()
    emb_matrix, _, _ = store.load()
    if emb_matrix.size == 0:
        return {"answer": "No documents ingested yet.", "contexts": [], "product_facts": []}
    model = get_model()
    if top_k is None:
        top_k = getattr(settings, 'rag_top_k', 4)
    qvec = model.encode([query], convert_to_numpy=True, normalize_embeddings=True)
    docs = store.query(qvec, top_k=top_k)
    # Inventory facts
    prod_answer = _answer_from_products(query)
    product_facts = prod_answer.splitlines() if prod_answer else []
    # Fallback textual answer
    answer = prod_answer if prod_answer else f"Found {len(docs)} relevant chunks. Mocked answer for: {query}"
    return {"answer": answer, "contexts": docs, "product_facts": product_facts}

def _answer_from_products(query: str) -> str:
    tokens = [t for t in ''.join([c if c.isalnum() else ' ' for c in query]).split() if len(t) >= 3]
    if not tokens:
        return ''
    db = SessionLocal()
    try:
        q = db.query(Product)
        # Build OR of Name LIKE tokens
        from sqlalchemy import or_
        ors = [Product.Name.ilike(f"%{t}%") for t in tokens]
        q = q.filter(or_(*ors)).limit(5)
        matches = q.all()
        if not matches:
            return ''
        lines = []
        for m in matches:
            availability = 'Available' if (m.Total_Qty or 0) > 0 else 'Out of stock'
            place = m.Place or 'Unknown location'
            qty = int(m.Total_Qty or 0)
            price = m.Current_User_Price if m.Current_User_Price is not None else m.Current_QTY_Price
            price_str = f" at price {price}" if price is not None else ''
            lines.append(f"{m.Name}: {availability} (qty {qty}) in {place}{price_str}.")
        return "\n".join(lines)
    finally:
        db.close()

# --- Product-level embedding sync (MySQL → embeddings store) ---

def index_product_snapshot(product: Any) -> None:
    """Create/update embeddings for a product row. Concatenate key fields into text."""
    fields = [
        product.Name or '',
        product.Description or '',
        product.Category or '',
        product.Place or '',
        str(product.Total_Qty or ''),
        str(product.Current_QTY_Price or ''),
        str(product.Current_User_Price or ''),
    ]
    text = " \n".join([str(x) for x in fields if x is not None])
    store = get_vector_store()
    # Remove previous embeddings for this product, then add one fresh chunk
    store.delete_product_row(product.Name)
    model = get_model()
    vec = model.encode([text], convert_to_numpy=True, normalize_embeddings=True)
    metadata = {
        'source': 'product_row',
        'product_id': product.Name,
        'filename': None,
        'order_index': 0,
    }
    store.add_item(vec, metadata, text)

def delete_product_embeddings(product_name: str) -> None:
    store = get_vector_store()
    store.delete_product_row(product_name)

def reindex_all_products() -> int:
    from ..database.connection import SessionLocal as _SL
    from ..models.product import Product as _Product
    db = _SL()
    try:
        products = db.query(_Product).all()
        for p in products:
            index_product_snapshot(p)
        return len(products)
    finally:
        db.close()

