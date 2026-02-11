import sqlite3
import json
import datetime
from typing import Optional, Dict, List
import logging

logger = logging.getLogger(__name__)

class ChunkStore:
    def __init__(self, db_path: str = "docseek.db"):
        self.conn = sqlite3.connect(db_path, check_same_thread=False)
        self._create_tables()

    def _create_tables(self):
        try:
            self.conn.execute("""
                CREATE TABLE IF NOT EXISTS chunks (
                    id TEXT PRIMARY KEY,
                    content TEXT,
                    metadata TEXT
                )
            """)
            self.conn.execute("""
                CREATE TABLE IF NOT EXISTS documents (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    filename TEXT,
                    chunks_count INTEGER,
                    file_size INTEGER,
                    ingested_at TEXT
                )
            """)
            self.conn.commit()
        except Exception as e:
            logger.error(f"Failed to create tables: {e}")

    def add_chunk(self, chunk_id: str, content: str, metadata: Dict = {}):
        try:
            self.conn.execute(
                "INSERT OR REPLACE INTO chunks (id, content, metadata) VALUES (?, ?, ?)",
                (chunk_id, content, json.dumps(metadata)),
            )
            self.conn.commit()
        except Exception as e:
            logger.error(f"Failed to add chunk {chunk_id}: {e}")

    def get_chunk(self, chunk_id: str) -> Optional[Dict]:
        try:
            cursor = self.conn.execute(
                "SELECT id, content, metadata FROM chunks WHERE id = ?", (chunk_id,)
            )
            row = cursor.fetchone()
            if row:
                return {
                    "id": row[0],
                    "content": row[1],
                    "metadata": json.loads(row[2]),
                }
            return None
        except Exception as e:
            logger.error(f"Failed to get chunk {chunk_id}: {e}")
            return None

    def add_document(self, filename: str, chunks_count: int, file_size: int):
        try:
            self.conn.execute(
                "INSERT INTO documents (filename, chunks_count, file_size, ingested_at) VALUES (?, ?, ?, ?)",
                (filename, chunks_count, file_size, datetime.datetime.utcnow().isoformat()),
            )
            self.conn.commit()
        except Exception as e:
            logger.error(f"Failed to add document {filename}: {e}")

    def get_all_documents(self) -> List[Dict]:
        try:
            cursor = self.conn.execute(
                "SELECT id, filename, chunks_count, file_size, ingested_at FROM documents ORDER BY id DESC"
            )
            rows = cursor.fetchall()
            return [
                {
                    "id": r[0],
                    "filename": r[1],
                    "chunks_count": r[2],
                    "file_size": r[3],
                    "ingested_at": r[4],
                }
                for r in rows
            ]
        except Exception as e:
            logger.error(f"Failed to list documents: {e}")
            return []
