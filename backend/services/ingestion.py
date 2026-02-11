import uuid
from typing import List, Dict, Any
from sentence_transformers import SentenceTransformer
from pypdf import PdfReader
from io import BytesIO
import logging

logger = logging.getLogger(__name__)

class IngestionService:
    def __init__(self):
        # We initialize the model here. 
        # In production, we might want to do this asynchronously or on startup to avoid blocking checking requests if possible,
        # but for simplicity we load it here.
        logger.info("Loading embedding model (all-MiniLM-L6-v2)...")
        self.model = SentenceTransformer('all-MiniLM-L6-v2')
        logger.info("Embedding model loaded.")

    def extract_text_from_pdf(self, file_content: bytes) -> str:
        try:
            reader = PdfReader(BytesIO(file_content))
            text = ""
            for page in reader.pages:
                extracted = page.extract_text()
                if extracted:
                    text += extracted + "\n"
            return text
        except Exception as e:
            logger.error(f"Failed to extract text from PDF: {e}")
            raise

    def chunk_text(self, text: str, chunk_size: int = 500, overlap: int = 50) -> List[str]:
        chunks = []
        start = 0
        text_len = len(text)
        
        while start < text_len:
            end = start + chunk_size
            chunk = text[start:end]
            # Verify we don't split words aggressively? 
            # For now simple slicing.
            chunks.append(chunk)
            start += chunk_size - overlap
        
        return chunks

    def embed_documents(self, chunks: List[str]) -> List[List[float]]:
        embeddings = self.model.encode(chunks, convert_to_numpy=True)
        return embeddings.tolist()

    def process_document(self, filename: str, content: bytes) -> List[Dict[str, Any]]:
        """
        Full pipeline: attributes -> text -> chunks -> embeddings
        Returns a list of items ready for insertion/storage.
        """
        text = self.extract_text_from_pdf(content)
        chunks = self.chunk_text(text)
        embeddings = self.embed_documents(chunks)
        
        items = []
        for i, (chunk, vector) in enumerate(zip(chunks, embeddings)):
            doc_id = str(uuid.uuid4())
            items.append({
                "id": doc_id,
                "vector": vector,
                "content": chunk,
                "metadata": {"filename": filename, "chunk_index": i}
            })
            
        return items

    def get_dimension(self) -> int:
        return self.model.get_sentence_embedding_dimension()
