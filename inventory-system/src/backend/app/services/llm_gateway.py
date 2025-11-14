# LLM Gateway client using Ollama-compatible API
from __future__ import annotations
from typing import List, Dict, Any
import requests
from ..utils.logging_config import logger

try:
    from config import settings
except Exception:
    class _S:
        llm_gateway_url = "http://localhost:11434/api/generate"
        llm_model = "llama3.1:8b"
        llm_temperature = 0.2
        ai_enable_generation = False
    settings = _S()


def generate(prompt: str, system: str | None = None, max_tokens: int = 512) -> Dict[str, Any]:
    """Call Ollama /api/generate endpoint with streaming disabled (simple request)."""
    payload = {
        "model": settings.llm_model,
        "prompt": prompt if system is None else f"<system>{system}</system>\n{prompt}",
        "stream": False,
        "options": {
            "temperature": settings.llm_temperature,
            "num_predict": max_tokens
        }
    }
    try:
        resp = requests.post(settings.llm_gateway_url, json=payload, timeout=60)
        resp.raise_for_status()
        data = resp.json()
        return {
            "response": data.get("response", ""),
            "model": data.get("model"),
            "done": data.get("done", True)
        }
    except Exception as e:
        logger.error(f"LLM generate failed: {e}")
        return {"error": str(e)}