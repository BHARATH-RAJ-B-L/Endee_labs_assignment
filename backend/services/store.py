import sqlite3
import json
from typing import Optional, Dict
import logging

logger = logging.getLogger(__name__)

class ChunkStore:
    def __init__(self, db_path: str = "researchmind.db"):
        self.conn = sqlite3.connect(db_path, check_same_thread=False)
        self.create_table()

    def create_table(self):
        try:
            query = """
            CREATE TABLE IF NOT EXISTS chunks (
                id TEXT PRIMARY KEY,
                content TEXT,
                metadata TEXT
            )
            """
            self.conn.execute(query)
            self.conn.commit()
        except Exception as e:
            logger.error(f"Failed to create table: {e}")

    def add_chunk(self, chunk_id: str, content: str, metadata: Dict = {}):
        try:
            query = "INSERT OR REPLACE INTO chunks (id, content, metadata) VALUES (?, ?, ?)"
            self.conn.execute(query, (chunk_id, content, json.dumps(metadata)))
            self.conn.commit()
        except Exception as e:
            logger.error(f"Failed to add chunk {chunk_id}: {e}")

    def get_chunk(self, chunk_id: str) -> Optional[Dict]:
        try:
            query = "SELECT id, content, metadata FROM chunks WHERE id = ?"
            cursor = self.conn.execute(query, (chunk_id,))
            row = cursor.fetchone()
            if row:
                return {
                    "id": row[0],
                    "content": row[1],
                    "metadata": json.loads(row[2])
                }
            return None
        except Exception as e:
            logger.error(f"Failed to get chunk {chunk_id}: {e}")
            return None
