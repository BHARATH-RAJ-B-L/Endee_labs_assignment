# ResearchMind — Intelligent Document Assistant

> An AI-powered **Semantic Search** and **RAG-ready** application built on top of the [Endee Vector Database](https://github.com/EndeeLabs/endee).

Upload PDF documents, automatically extract and embed their content, and perform **meaning-based search** across all your documents — powered by vector similarity using Endee.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| **Semantic Search** | Find information by *meaning*, not just keywords. Uses `sentence-transformers/all-MiniLM-L6-v2` embeddings. |
| **PDF Ingestion** | Drag-and-drop PDF upload → text extraction → chunking → embedding → indexing in Endee. |
| **Vector Database** | Uses **Endee** (high-performance C++ vector DB) for fast nearest-neighbor search. |
| **Premium UI** | Dark mode, glassmorphism effects, smooth animations (Framer Motion). |
| **RAG-Ready** | Retrieval pipeline structured for LLM integration (OpenAI / Ollama pluggable). |
| **One-Command Startup** | `./run_all.sh` starts Endee + Backend + Frontend together. |

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                    ResearchMind Architecture                  │
│                                                              │
│  ┌─────────────┐    HTTP     ┌──────────────────┐            │
│  │   React UI  │ ──────────▶ │  FastAPI Backend  │            │
│  │  (Vite +    │             │   Port 8000       │            │
│  │  Tailwind)  │             └────────┬──────────┘            │
│  │  Port 5173  │                      │                       │
│  └─────────────┘                      │                       │
│                              ┌────────┴────────┐              │
│                              │                 │              │
│                         ┌────▼─────┐    ┌──────▼───────┐      │
│                         │  Endee   │    │   SQLite     │      │
│                         │ (Vectors)│    │ (Text/Meta)  │      │
│                         │ Port 8080│    │  chunks.db   │      │
│                         └──────────┘    └──────────────┘      │
│                                                              │
│  Embedding Model: sentence-transformers/all-MiniLM-L6-v2     │
│  Vector Dimensions: 384                                       │
└──────────────────────────────────────────────────────────────┘
```

### How It Works

1. **Ingestion Flow**: Upload PDF → Extract text → Split into chunks → Generate 384-dim embeddings → Store vectors in Endee + text in SQLite.
2. **Search Flow**: Enter query → Embed query → Search Endee for nearest vectors → Retrieve text chunks from SQLite → Return ranked results.

---

## 📂 Project Structure

```
endee-master/
├── backend/                    # Python FastAPI backend
│   ├── main.py                 # API endpoints (/api/health, /api/ingest, /api/search)
│   ├── clients/
│   │   └── endee_client.py     # Endee vector DB client (handles MsgPack)
│   ├── services/
│   │   ├── ingestion.py        # PDF extraction, chunking, embedding
│   │   ├── store.py            # SQLite chunk storage
│   │   └── rag.py              # RAG service (pluggable LLM)
│   ├── requirements.txt        # Python dependencies
│   └── test_services.py        # Integration tests
├── frontend_app/               # React frontend
│   ├── src/
│   │   ├── App.jsx             # Main application with tab navigation
│   │   ├── Layout.jsx          # Sidebar with glassmorphism design
│   │   ├── IngestionView.jsx   # File upload with drag-and-drop
│   │   ├── SearchView.jsx      # Semantic search interface
│   │   ├── api.js              # Backend API client
│   │   └── index.css           # Tailwind + custom dark theme
│   ├── tailwind.config.js      # Premium color palette
│   └── package.json
├── start_endee.sh              # Start Endee (Docker or local binary)
├── run_all.sh                  # One-command full stack startup
├── run.sh                      # Endee binary runner (from upstream)
├── install.sh                  # Endee build script (from upstream)
└── README.md                   # This file
```

---

## 🚀 Getting Started

### Prerequisites

- **OS**: Linux (Ubuntu 22.04+ recommended) or WSL
- **Python**: 3.10+
- **Node.js**: 18+ (or the script uses a local copy in `node_bin/`)
- **Endee**: Built locally or running via Docker

### Step 1: Build & Start Endee

**Option A — Using the install script (recommended):**
```bash
chmod +x install.sh run.sh
./install.sh --release --avx2    # Build Endee (use --neon for Apple Silicon)
./run.sh                          # Start Endee on port 8080
```

**Option B — Using Docker:**
```bash
docker build --build-arg BUILD_ARCH=avx2 -t endee-oss:latest -f ./infra/Dockerfile .
docker run -p 8080:8080 -v endee-data:/data endee-oss:latest
```

**Option C — Using Docker Hub (no build needed):**
```bash
docker run -p 8080:8080 -v endee-data:/data endeeio/endee-server:latest
```

Verify Endee is running:
```bash
curl http://localhost:8080/api/v1/index/list
# Expected: {"indexes":[]}
```

### Step 2: Set Up the Python Backend

```bash
# Create virtual environment and install dependencies
python3 -m venv venv
source venv/bin/activate
pip install -r backend/requirements.txt

# Start the FastAPI server
export PYTHONPATH=$PYTHONPATH:$(pwd)/backend
uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

The first startup downloads the embedding model (~90MB) — subsequent starts are instant.

### Step 3: Set Up the React Frontend

```bash
cd frontend_app
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

### Quick Start (All-in-One)

If Endee is already running, use the convenience script:
```bash
chmod +x run_all.sh
./run_all.sh
```
This starts the backend (port 8000) and frontend (port 5173) together.

---

## 🔧 API Reference

### `GET /api/health`
Returns backend and Endee connection status.
```json
{ "status": "ok", "endee": "connected" }
```

### `POST /api/ingest`
Upload a PDF for indexing.
```bash
curl -X POST http://localhost:8000/api/ingest \
  -F "file=@document.pdf"
```
**Response:**
```json
{
  "status": "success",
  "filename": "document.pdf",
  "chunks_count": 42,
  "index_name": "research_mind_docs"
}
```

### `POST /api/search`
Search across ingested documents.
```bash
curl -X POST http://localhost:8000/api/search \
  -H "Content-Type: application/json" \
  -d '{"query": "How do I create an index?", "top_k": 5}'
```
**Response:**
```json
[
  {
    "id": "uuid",
    "content": "To create an index, use the create endpoint...",
    "score": 0.8523,
    "metadata": { "filename": "document.pdf", "chunk_index": 3 }
  }
]
```

---

## 🧪 Testing

Run the integration test to verify the full pipeline:
```bash
source venv/bin/activate
python backend/test_services.py
```

This test:
1. Creates an Endee index
2. Generates embeddings from sample text
3. Inserts vectors into Endee
4. Performs a search query
5. Verifies results are returned correctly

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Vector Database** | [Endee](https://github.com/EndeeLabs/endee) (C++, high-performance) |
| **Backend** | Python, FastAPI, Uvicorn |
| **Embeddings** | `sentence-transformers/all-MiniLM-L6-v2` (384 dimensions) |
| **Text Storage** | SQLite (for chunk text and metadata) |
| **Frontend** | React 18, Vite 5, Tailwind CSS 3 |
| **Animations** | Framer Motion |
| **Serialization** | MsgPack (for Endee API communication) |

---

## 📜 License

This project is built on top of Endee, which is licensed under [Apache License 2.0](LICENSE).
