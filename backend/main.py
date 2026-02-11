from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict
import uvicorn
import logging
import datetime

from clients.endee_client import EndeeClient
from services.ingestion import IngestionService
from services.store import ChunkStore
from services.rag import RAGService

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("DocSeek")

app = FastAPI(title="DocSeek API", description="Backend for DocSeek — Intelligent Document Search")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

INDEX_NAME = "docseek_docs"

endee_client = EndeeClient()
chunk_store = ChunkStore(db_path="docseek.db")
ingestion_service = None
rag_service = RAGService()

def get_ingestion_service():
    global ingestion_service
    if ingestion_service is None:
        ingestion_service = IngestionService()
    return ingestion_service

class SearchRequest(BaseModel):
    query: str
    top_k: int = 5

class SearchResult(BaseModel):
    id: str
    content: str
    score: float
    metadata: Dict

@app.on_event("startup")
async def startup_event():
    success = endee_client.create_index(INDEX_NAME, 384, metric="cosine")
    if success:
        logger.info(f"Index '{INDEX_NAME}' ready.")
    else:
        logger.warning(f"Failed to create index '{INDEX_NAME}'.")

@app.get("/api/health")
async def health_check():
    endee_status = endee_client.health_check()
    return {
        "status": "ok",
        "service": "DocSeek Backend",
        "endee_connected": endee_status,
    }

@app.post("/api/ingest")
async def ingest_document(files: List[UploadFile] = File(...)):
    """Upload one or more PDFs. Extract, chunk, embed, and index."""
    results = []
    service = get_ingestion_service()

    for file in files:
        logger.info(f"Ingesting: {file.filename}")
        content = await file.read()

        try:
            processed_items = service.process_document(file.filename, content)

            vectors_for_endee = []
            for item in processed_items:
                vectors_for_endee.append({
                    "id": item["id"],
                    "vector": item["vector"],
                })
                chunk_store.add_chunk(item["id"], item["content"], item["metadata"])

            success = endee_client.insert_vectors(INDEX_NAME, vectors_for_endee)

            # Record in documents table
            chunk_store.add_document(
                filename=file.filename,
                chunks_count=len(processed_items),
                file_size=len(content),
            )

            results.append({
                "filename": file.filename,
                "status": "success" if success else "failed",
                "chunks_count": len(processed_items),
            })
        except Exception as e:
            logger.error(f"Ingestion failed for {file.filename}: {e}")
            results.append({
                "filename": file.filename,
                "status": "error",
                "detail": str(e),
            })

    return {"results": results}

@app.get("/api/documents")
async def list_documents():
    """List all ingested documents with metadata."""
    docs = chunk_store.get_all_documents()
    return {"documents": docs}

@app.post("/api/search", response_model=List[SearchResult])
async def search(request: SearchRequest):
    service = get_ingestion_service()
    query_vector = service.embed_documents([request.query])[0]
    results = endee_client.search(INDEX_NAME, query_vector, top_k=request.top_k)

    response_items = []
    for res in results:
        doc_id = res.get("id")
        score = res.get("distance", 0.0)
        chunk_data = chunk_store.get_chunk(doc_id)
        if chunk_data:
            response_items.append({
                "id": doc_id,
                "content": chunk_data["content"],
                "score": score,
                "metadata": chunk_data["metadata"],
            })
        else:
            response_items.append({
                "id": doc_id,
                "content": "[Content not found]",
                "score": score,
                "metadata": {},
            })

    return response_items

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
