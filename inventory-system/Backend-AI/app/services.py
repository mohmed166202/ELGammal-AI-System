from typing import List, Tuple
import io
import fitz  # PyMuPDF

def extract_text_from_pdf_bytes(data: bytes) -> str:
  doc = fitz.open(stream=data, filetype='pdf')
  texts: List[str] = []
  for page in doc:
    texts.append(page.get_text())
  return "\n".join(texts)


