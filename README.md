# DocSeek — Intelligent Document Search

> An AI-powered **Semantic Search** and **RAG-ready** application built on top of the [Endee Vector Database](https://github.com/EndeeLabs/endee).

Upload PDF documents, automatically extract and embed their content, and perform **meaning-based search** across all your documents — powered by vector similarity using Endee.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| **Semantic Search** | Find information by *meaning*, not just keywords. Uses `sentence-transformers/all-MiniLM-L6-v2`. |
| **Multi-File Ingestion** | Drag-and-drop multiple PDFs at once with per-file progress tracking. |
| **Document Library** | View all ingested documents with metadata (filename, chunks, size, date). |
| **Search Highlighting** | Query terms are highlighted in search results for easy scanning. |
| **Export Results** | Copy or download search results as JSON. |
| **Search History** | Recently searched queries shown as quick-access chips. |
| **Vector Database** | Uses **Endee** (high-performance C++ vector DB) for fast nearest-neighbor search. |
| **Premium UI** | Dark mode, glassmorphism, smooth animations (Framer Motion). |
| **RAG-Ready** | Retrieval pipeline structured for LLM integration (OpenAI / Ollama pluggable). |

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                     DocSeek Architecture                      │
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
│                         │ Port 8080│    │  docseek.db  │      │
│                         └──────────┘    └──────────────┘      │
│                                                              │
│  Embedding Model: sentence-transformers/all-MiniLM-L6-v2     │
│  Vector Dimensions: 384                                       │
└──────────────────────────────────────────────────────────────┘
```

### How It Works

1. **Ingestion**: Upload PDFs → Extract text → Split into chunks → Generate 384-dim embeddings → Store vectors in Endee + text in SQLite.
2. **Search**: Enter query → Embed query → Search Endee for nearest vectors → Retrieve text from SQLite → Return highlighted, ranked results.

---

## 📂 Project Structure

```
endee-master/
├── backend/                    # Python FastAPI backend
│   ├── main.py                 # API endpoints (/api/health, /api/ingest, /api/search, /api/documents)
│   ├── clients/
│   │   └── endee_client.py     # Endee vector DB client (handles MsgPack)
│   ├── services/
│   │   ├── ingestion.py        # PDF extraction, chunking, embedding
│   │   ├── store.py            # SQLite storage (chunks + documents tables)
│   │   └── rag.py              # RAG service (pluggable LLM)
│   ├── requirements.txt        # Python dependencies
│   └── test_services.py        # Integration tests
├── frontend_app/               # React frontend
│   ├── src/
│   │   ├── App.jsx             # Main app with tab navigation
│   │   ├── Layout.jsx          # Sidebar with glassmorphism design
│   │   ├── IngestionView.jsx   # Multi-file upload with progress tracking
│   │   ├── SearchView.jsx      # Semantic search with highlighting & export
│   │   ├── LibraryView.jsx     # Document library with stats & metadata table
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
./install.sh --release --avx2    # use --neon for Apple Silicon
./run.sh                          # Start on port 8080
```

**Option B — Using Docker:**
```bash
docker build --build-arg BUILD_ARCH=avx2 -t endee-oss:latest -f ./infra/Dockerfile .
docker run -p 8080:8080 -v endee-data:/data endee-oss:latest
```

**Option C — Docker Hub (no build needed):**
```bash
docker run -p 8080:8080 -v endee-data:/data endeeio/endee-server:latest
```

Verify Endee is running:
```bash
curl http://localhost:8080/api/v1/index/list
```

### Step 2: Set Up the Python Backend

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r backend/requirements.txt

export PYTHONPATH=$PYTHONPATH:$(pwd)/backend
uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

### Step 3: Set Up the React Frontend

```bash
cd frontend_app
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

### Quick Start (All-in-One)

```bash
chmod +x run_all.sh
./run_all.sh
# Opens at http://localhost:5173
```

---

## 🔧 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Backend & Endee status |
| `POST` | `/api/ingest` | Upload one or more PDFs (multipart/form-data) |
| `POST` | `/api/search` | Semantic search (`{ "query": "...", "top_k": 5 }`) |
| `GET` | `/api/documents` | List all ingested documents with metadata |

### Example: Ingest a PDF
```bash
curl -X POST http://localhost:8000/api/ingest -F "files=@document.pdf"
```

### Example: Search
```bash
curl -X POST http://localhost:8000/api/search \
  -H "Content-Type: application/json" \
  -d '{"query": "How do I create an index?", "top_k": 5}'
```

---

## 🧪 Testing

```bash
source venv/bin/activate
python backend/test_services.py
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Vector Database** | [Endee](https://github.com/EndeeLabs/endee) (C++, high-performance) |
| **Backend** | Python, FastAPI, Uvicorn |
| **Embeddings** | `sentence-transformers/all-MiniLM-L6-v2` (384 dimensions) |
| **Text Storage** | SQLite (chunks + document metadata) |
| **Frontend** | React 18, Vite 5, Tailwind CSS 3 |
| **Animations** | Framer Motion |
| **Serialization** | MsgPack (for Endee API communication) |

---

## 📜 License

Built on top of Endee, licensed under [Apache License 2.0](LICENSE).
