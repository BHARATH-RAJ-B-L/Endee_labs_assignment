# Endee Semantic Search Demo

This project demonstrates a practical use case of the **Endee Vector Database**: **Semantic Search**.

It consists of a Python-based web application (Streamlit) that allows you to:
1.  **Ingest** raw text documents (chunking, embedding, indexing).
2.  **Search** through the documents using natural language queries.

## Prerequisites

- **Endee Vector Database**: Must be running locally on port `8080`.
- **Python 3.8+**
- **Clang 19+** (For building Endee, if not using Docker)

## Setup

### 1. Start Endee
If you haven't built Endee yet, follow the instructions in the root [README](../README.md).

Quick start (from root directory):
```bash
# Build (if needed)
./install.sh --release --avx2

# Run
./run.sh
```

### 2. Install Demo Dependencies
Navigate to the `demo` directory and install the required Python packages:

```bash
cd demo
pip install -r requirements.txt
```

## Running the Demo

1.  Ensure Endee is running.
2.  Run the Streamlit app:

```bash
streamlit run app.py
```

3.  Open your browser at `http://localhost:8501`.

## Usage

### Ingestion Tab
1.  Enter a name for your index (e.g., `my_docs`).
2.  Click **Create/Reset Index**.
3.  Paste some text into the text area.
4.  Click **Index Text**.
    - The app will split the text into chunks.
    - Generate embeddings using `all-MiniLM-L6-v2`.
    - Upload vectors to Endee.

### Search Tab
1.  Switch to the "Search" tab.
2.  Enter a question or query.
3.  View the most relevant text chunks retrieved from Endee.

## Key Concepts
- **Vector Search**: Finding similar data based on meaning (embedding distance) rather than keyword matching.
- **Embeddings**: Converting text into numerical vectors that capture semantic meaning.
- **RAG (Retrieval-Augmented Generation)**: This demo implements the "Retrieval" part. You can extend it by feeding the retrieved text into an LLM (like GPT-4 or Llama 3) to generate answers.
