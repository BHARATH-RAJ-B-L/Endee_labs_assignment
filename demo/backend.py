import requests
import json
import logging
import time
from typing import List, Dict, Any, Optional

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class EndeeClient:
    def __init__(self, base_url: str = "http://localhost:8080", auth_token: Optional[str] = None):
        self.base_url = base_url.rstrip("/")
        self.headers = {"Content-Type": "application/json"}
        if auth_token:
            self.headers["Authorization"] = auth_token

    def health_check(self) -> bool:
        """Check if Endee server is running."""
        try:
            response = requests.get(f"{self.base_url}/api/v1/health", timeout=2)
            return response.status_code == 200
        except requests.RequestException:
            return False

    def create_index(self, index_name: str, dim: int, space_type: str = "cosine") -> Dict[str, Any]:
        """Create a new vector index."""
        url = f"{self.base_url}/api/v1/index/create"
        payload = {
            "index_name": index_name,
            "dim": dim,
            "space_type": space_type,
            "M": 32,
            "ef_con": 200
        }
        try:
            response = requests.post(url, headers=self.headers, json=payload)
            response.raise_for_status()
            logger.info(f"Index '{index_name}' created successfully.")
            return {"status": "success", "message": "Index created"}
        except requests.HTTPError as e:
            logger.error(f"Failed to create index: {e.response.text}")
            return {"status": "error", "message": e.response.text}

    def insert_vectors(self, index_name: str, vectors: List[Dict[str, Any]]) -> bool:
        """Insert vectors into the index.
           vectors format: [{"id": "doc_1", "vector": [0.1, ...], "sparse_indices": [], "sparse_values": []}]
        """
        url = f"{self.base_url}/api/v1/index/{index_name}/vector/insert"
        # Endee expects msgpack or json. Using JSON for simplicity here.
        try:
            # Batching could be implemented here for large datasets
            response = requests.post(url, headers=self.headers, json=vectors)
            response.raise_for_status()
            logger.info(f"Inserted {len(vectors)} vectors into '{index_name}'.")
            return True
        except requests.HTTPError as e:
            logger.error(f"Failed to insert vectors: {e.response.text}")
            return False

    def search(self, index_name: str, query_vector: List[float], k: int = 5) -> List[Dict[str, Any]]:
        """Search for similar vectors."""
        url = f"{self.base_url}/api/v1/index/{index_name}/search"
        payload = {
            "vector": query_vector,
            "k": k,
            "include_vectors": False
        }
        try:
            # Endee search returns msgpack by default in the C++ code I saw, 
            # I need to check if it supports JSON response or if I need to handle msgpack.
            # The code: `crow::response resp(200, std::string(sbuf.data(), sbuf.size())); resp.add_header("Content-Type", "application/msgpack");`
            # It seems it ALWAYS returns msgpack. 
            # So I need to accept msgpack.
            
            # Update: I need to install msgpack-python if strictly needed, 
            # but let's check if there's a JSON Accept header handling.
            # Looking at the C++ code again: 
            # `crow::response resp(200, std::string(sbuf.data(), sbuf.size()));`
            # It hardcodes msgpack response.
            
            # So I must use msgpack to decode the response.
            import msgpack
            
            headers = self.headers.copy()
            # headers["Accept"] = "application/msgpack" # It forces msgpack anyway

            response = requests.post(url, headers=headers, json=payload)
            response.raise_for_status()
            
            # Decode msgpack
            results = msgpack.unpackb(response.content, raw=False)
            return results
            
        except requests.HTTPError as e:
            logger.error(f"Search failed: {e.response.text}")
            return []
        except Exception as e:
            logger.error(f"An error occurred during search: {str(e)}")
            return []

    def list_indexes(self) -> List[Dict[str, Any]]:
        """List all indexes."""
        url = f"{self.base_url}/api/v1/index/list"
        try:
            response = requests.get(url, headers=self.headers)
            response.raise_for_status()
            return response.json().get("indexes", [])
        except requests.HTTPError:
            return []

# Helper for Embeddings
try:
    from sentence_transformers import SentenceTransformer
except ImportError:
    SentenceTransformer = None

class EmbeddingModel:
    def __init__(self, model_name: str = "all-MiniLM-L6-v2"):
        if SentenceTransformer is None:
            raise ImportError("sentence-transformers is not installed.")
        self.model = SentenceTransformer(model_name)
    
    def encode(self, texts: List[str]) -> List[List[float]]:
        embeddings = self.model.encode(texts, convert_to_numpy=True)
        return embeddings.tolist()
    
    def get_dimension(self) -> int:
        return self.model.get_sentence_embedding_dimension()
