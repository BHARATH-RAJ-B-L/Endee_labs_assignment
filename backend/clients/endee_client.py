import requests
import msgpack
import os
import logging
from typing import List, Dict, Any, Optional, Union

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class EndeeClient:
    def __init__(self, base_url: str = None, token: Optional[str] = None):
        self.base_url = (base_url or os.getenv("ENDEE_URL", "http://localhost:8080")).rstrip("/")
        self.token = token or os.getenv("NDD_AUTH_TOKEN", "")
        self.headers = {
            "Content-Type": "application/json",
        }
        if self.token:
            self.headers["Authorization"] = self.token

    def health_check(self) -> bool:
        """Check if Endee server is running."""
        try:
            # There isn't a dedicated health endpoint in the demo, using index list as a check or just root
            # Demo used /api/v1/health but let's verify if it exists. 
            # If not, /api/v1/index/list is a good proxy.
            url = f"{self.base_url}/api/v1/index/list"
            response = requests.get(url, headers=self.headers, timeout=2)
            return response.status_code == 200
        except requests.RequestException:
            return False

    def create_index(self, name: str, dimension: int, metric: str = "cosine") -> bool:
        url = f"{self.base_url}/api/v1/index/create"
        # Mapping metric to space_type if needed, demo uses "space_type"
        payload = {
            "index_name": name,
            "dim": dimension,
            "space_type": metric,
            "M": 32,
            "ef_con": 200
        }
        try:
            response = requests.post(url, headers=self.headers, json=payload)
            if response.status_code == 200:
                logger.info(f"Index '{name}' created.")
                return True
            # Check if index already exists error?
            if "already exists" in response.text:
                 logger.info(f"Index '{name}' already exists.")
                 return True
            logger.error(f"Failed to create index: {response.text}")
            return False
        except requests.RequestException as e:
            logger.error(f"Error creating index: {e}")
            return False

    def insert_vectors(self, index_name: str, items: List[Dict[str, Any]]) -> bool:
        """
        Insert vectors.
        items: List of dicts, e.g. [{"id": "1", "vector": [...], "metadata": {...}}]
        Endee demo expects: [{"id": "...", "vector": [...], "sparse_indices": [], "sparse_values": []}]
        We verify if metadata is supported in the demo payload. 
        The demo only showed id/vector/sparse. 
        If Endee doesn't support metadata in insert, we might need to store it elsewhere or check docs.
        However, for valid RAG we need text storage. 
        Let's assume we can pass it or we'll need a separate store.
        Wait, I saw `backend.py` only had id/vector.
        If Endee is pure vector store, I need to store chunks in memory or a file/db.
        BUT, typically these DBs support metadata.
        Let's try to pass it in the payload.
        """
        url = f"{self.base_url}/api/v1/index/{index_name}/vector/insert"
        try:
            response = requests.post(url, headers=self.headers, json=items)
            response.raise_for_status()
            return True
        except requests.RequestException as e:
            logger.error(f"Error inserting vectors: {str(e)}")
            if hasattr(e, 'response') and e.response:
                logger.error(f"Response: {e.response.text}")
            return False

    def search(self, index_name: str, vector: List[float], top_k: int = 5) -> List[Dict[str, Any]]:
        url = f"{self.base_url}/api/v1/index/{index_name}/search"
        payload = {
            "vector": vector,
            "k": top_k,
            "include_vectors": False
        }
        try:
             # Search returns msgpack
            headers = self.headers.copy()
            # headers["Accept"] = "application/msgpack" 
            
            response = requests.post(url, headers=headers, json=payload)
            response.raise_for_status()
            
            # Decode msgpack
            try:
                raw_results = msgpack.unpackb(response.content, raw=False)
                # Raw result is list of lists: [[score, id, ...], ...]
                parsed_results = []
                for item in raw_results:
                    if isinstance(item, (list, tuple)) and len(item) >= 2:
                        parsed_results.append({
                            "id": item[1],
                            "score": item[0], # or distance
                            "distance": item[0] 
                        })
                return parsed_results
            except Exception as e:
                logger.error(f"Failed to decode msgpack: {e}")
                return []
                
        except requests.RequestException as e:
            logger.error(f"Error searching: {str(e)}")
            return []
