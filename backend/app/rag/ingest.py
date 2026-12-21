"""Ingest local PDF/TXT/MD sources into Qdrant.

Usage:
  python -m app.rag.ingest path/to/official-financial-literacy.pdf --organization RBI --url https://...
Only ingest documents you are allowed to use. Keep source metadata for citations.
"""
import argparse, os, uuid
from pathlib import Path
import httpx
from pypdf import PdfReader
from sentence_transformers import SentenceTransformer

def chunks(text: str, size: int = 900, overlap: int = 120):
    text=" ".join(text.split())
    out=[]
    start=0
    while start < len(text):
        out.append(text[start:start+size])
        start += size-overlap
    return out

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("file")
    parser.add_argument("--title",default=None)
    parser.add_argument("--organization",default="Unknown source")
    parser.add_argument("--url",default="")
    args=parser.parse_args()
    path=Path(args.file)
    if path.suffix.lower()==".pdf":
        text="\n".join(page.extract_text() or "" for page in PdfReader(str(path)).pages)
    else:
        text=path.read_text(encoding="utf-8",errors="ignore")
    pieces=chunks(text)
    if not pieces: raise SystemExit("No extractable text found.")
    model=SentenceTransformer(os.getenv("EMBEDDING_MODEL","sentence-transformers/all-MiniLM-L6-v2"))
    vectors=model.encode(pieces,normalize_embeddings=True).tolist()
    url=os.environ["QDRANT_URL"].rstrip("/")
    key=os.getenv("QDRANT_API_KEY","")
    collection=os.getenv("QDRANT_COLLECTION","finpilot_financial_knowledge")
    headers={"api-key":key} if key else {}
    with httpx.Client(timeout=30) as client:
        info=client.get(f"{url}/collections/{collection}",headers=headers)
        if info.status_code==404:
            client.put(f"{url}/collections/{collection}",headers=headers,json={"vectors":{"size":len(vectors[0]),"distance":"Cosine"}}).raise_for_status()
        points=[]
        for i,(piece,vector) in enumerate(zip(pieces,vectors)):
            points.append({"id":str(uuid.uuid4()),"vector":vector,"payload":{"title":args.title or path.stem,"organization":args.organization,"url":args.url,"text":piece,"chunk":i}})
        client.put(f"{url}/collections/{collection}/points?wait=true",headers=headers,json={"points":points}).raise_for_status()
    print(f"Ingested {len(points)} chunks into {collection}")

if __name__=="__main__":
    main()
