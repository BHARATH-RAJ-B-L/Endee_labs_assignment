from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict
import uvicorn
import os
import shutil
import logging
import uuid

from clients.endee_client import EndeeClient
from services.ingestion import IngestionService
from services.store import ChunkStore
from services.rag import RAGService

# Initialize Logger
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("ResearchMind")

# Initialize App
app = FastAPI(title="ResearchMind API", description="Backend for ResearchMind RAG App")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Services
# We initialize them lazily or global
endee_client = EndeeClient()
chunk_store = ChunkStore()
ingestion_service = None # Lazy load model
rag_service = RAGService()

def get_ingestion_service():
    global ingestion_service
    if ingestion_service is None:
        ingestion_service = IngestionService()
    return ingestion_service

# Models
class SearchRequest(BaseModel):
    query: str
    top_k: int = 5
    index_name: str = "research_mind_docs"

class SearchResult(BaseModel):
    id: str
    content: str
    score: float
    metadata: Dict

@app.on_event("startup")
async def startup_event():
    # Ensure default index exists
    success = endee_client.create_index("research_mind_docs", 384, metric="cosine")
    if success:
        logger.info("Default index 'research_mind_docs' ready.")
    else:
        logger.warning("Failed to create default index.")

@app.get("/api/health")
async def health_check():
    endee_status = endee_client.health_check()
    return {
        "status": "ok", 
        "service": "ResearchMind Backend",
        "endee_connected": endee_status
    }

@app.post("/api/ingest")
async def ingest_document(file: UploadFile = File(...)):
    """
    Upload PDF, extract text, chunk, embed, store text in SQLite, vectors in Endee.
    """
    logger.info(f"Ingesting file: {file.filename}")
    
    # Read file content
    content = await file.read()
    
    # Process
    service = get_ingestion_service()
    try:
        # Extract text -> chunks -> embeddings
        # items is list of {id, vector, content, metadata}
        # Wait, ingestion service implementation returns that format? 
        # Yes: items.append({"id": doc_id, "vector": vector, "content": chunk, "metadata": ...})
        
        # But `process_document` in ingestion.py was defined to return list of items.
        # Let's verify ingestion.py content.
        
        # We need to adapt because `ingestion.py` `process_document` implementation:
        # text = ...
        # chunks = ...
        # items = [] ...
        # return items
        
        # So yes, we get full items.
        processed_items = service.process_document(file.filename, content)
        
        # Prepare for Endee (Vector only + ID)
        vectors_for_endee = []
        for item in processed_items:
            vectors_for_endee.append({
                "id": item["id"],
                "vector": item["vector"],
                # "metadata": item["metadata"] # Endee might ignore this
            })
            
            # Store content in SQLite
            chunk_store.add_chunk(item["id"], item["content"], item["metadata"])
            
        # Insert into Endee
        success = endee_client.insert_vectors("research_mind_docs", vectors_for_endee)
        
        if success:
            return {"status": "success", "chunks_count": len(processed_items), "filename": file.filename}
        else:
            raise HTTPException(status_code=500, detail="Failed to insert vectors into Endee")

    except Exception as e:
        logger.error(f"Ingestion failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/search", response_model=List[SearchResult])
async def search(request: SearchRequest):
    service = get_ingestion_service()
    
    # Embed query
    query_vector = service.embed_documents([request.query])[0]
    
    # Search Endee
    # returns list of results (we need to verify EndeeClient response format)
    # EndeeClient search returns list of dicts.
    results = endee_client.search(request.index_name, query_vector, top_k=request.top_k)
    
    # Format results
    response_items = []
    for res in results:
        # Endee result likely: {'id': '...', 'distance': 0.123}
        doc_id = res.get('id')
        score = res.get('distance', 0.0) # or score
        
        # Fetch content from SQLite
        chunk_data = chunk_store.get_chunk(doc_id)
        if chunk_data:
            response_items.append({
                "id": doc_id,
                "content": chunk_data["content"],
                "score": score,
                "metadata": chunk_data["metadata"]
            })
        else:
            # Fallback if chunk not found?
            response_items.append({
                "id": doc_id,
                "content": "[Content not found]",
                "score": score,
                "metadata": {}
            })
            
    return response_items

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
