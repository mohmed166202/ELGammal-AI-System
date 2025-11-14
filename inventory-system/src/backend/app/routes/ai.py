from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException
from typing import List, Optional
from ..utils.logging_config import logger
from ..services.rag_service import ingest_files, query_rag, reindex_all_products
from ..services.llm_gateway import generate as llm_generate
from config import settings

router = APIRouter()

@router.post('/ingest')
async def ingest(files: List[UploadFile] = File(...)):
    filenames = [f.filename for f in files]
    logger.info(f"AI ingest received files: {filenames}")
    raw_files = []
    for f in files:
        content = await f.read()
        raw_files.append({"filename": f.filename, "content": content})
    result = ingest_files(raw_files)
    return {"message": "Ingestion complete", **result}

@router.post('/ask')
async def ask(payload: dict):
    query = payload.get('query', '')
    if not query:
        raise HTTPException(status_code=400, detail='query is required')
    top_k = payload.get('top_k')
    try:
        if top_k is not None:
            top_k = int(top_k)
    except Exception:
        raise HTTPException(status_code=400, detail='top_k must be an integer')

    result = query_rag(query) if top_k is None else query_rag(query, top_k=top_k)
    if top_k is not None:
        result['used_top_k'] = top_k

    # If generation is enabled, craft prompt from contexts and query
    if getattr(settings, 'ai_enable_generation', False) and result.get('contexts'):
        contexts = result['contexts']
        context_texts = "\n\n".join([c.get('text', '') for c in contexts])
        facts = result.get('product_facts', [])
        facts_text = "\n".join(facts) if facts else ""
        system = (
            "You are an inventory assistant. Use the provided context chunks and product facts to answer concisely. "
            "If you don't have enough information, say you are not sure and suggest next steps."
        )
        prompt = (
            f"Question: {query}\n\n"
            f"Context:\n{context_texts}\n\n"
            + (f"Product Facts:\n{facts_text}\n\n" if facts_text else "")
            + "Answer:"
        )
        gen = llm_generate(prompt=prompt, system=system, max_tokens=600)
        if 'response' in gen:
            result['answer'] = gen['response']
            result['model'] = gen.get('model')
        else:
            result['llm_error'] = gen.get('error')

    return result

@router.post('/search')
async def search(payload: dict):
    q = payload.get('query', '')
    if not q:
        raise HTTPException(status_code=400, detail='query is required')
    # TODO: web search + pdf fetch + extract
    return {
        "source_url": "https://example.com/sample.pdf",
        "filename": "sample.pdf",
        "text": f"Extracted content for query: {q}..."
    }

@router.post('/save-datasheet')
async def save_datasheet(payload: dict):
    # TODO: persist metadata + embeddings and link to products
    return {"status": "saved", "payload": payload}

@router.post('/reindex')
async def reindex():
    count = reindex_all_products()
    return {"status": "ok", "products_indexed": count}


