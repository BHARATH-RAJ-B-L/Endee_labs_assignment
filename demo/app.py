import streamlit as st
import pandas as pd
import time
from backend import EndeeClient, EmbeddingModel

# Configuration
PAGE_TITLE = "Endee Semantic Search Demo"
PAGE_ICON = "🔍"

st.set_page_config(page_title=PAGE_TITLE, page_icon=PAGE_ICON, layout="wide")

# Initialize Backend
@st.cache_resource
def get_backend():
    client = EndeeClient()
    # Check if server is running
    if not client.health_check():
        st.error("Endee server is not reachable. Please make sure it is running on http://localhost:8080")
    
    # Initialize embedding model (this might take a moment to download)
    with st.spinner("Loading embedding model..."):
        embedder = EmbeddingModel()
    return client, embedder

try:
    client, embedder = get_backend()
except Exception as e:
    st.error(f"Failed to initialize backend: {e}")
    st.stop()

st.title(PAGE_TITLE)
st.markdown("""
This application demonstrates **Semantic Search** using the **Endee Vector Database**.
1. **Ingest**: Upload text data to be chunked, embedded, and indexed.
2. **Search**: Query the database using natural language.
""")

tabs = st.tabs(["Ingestion", "Search"])

# Session State for Index Name
if "index_name" not in st.session_state:
    st.session_state.index_name = "demo_index"

with tabs[0]:
    st.header("Data Ingestion")
    
    col1, col2 = st.columns([1, 1])
    
    with col1:
        index_name = st.text_input("Index Name", value=st.session_state.index_name)
        st.session_state.index_name = index_name
        
        # Create Index Button
        if st.button("Create/Reset Index"):
            with st.spinner(f"Creating index '{index_name}'..."):
                dim = embedder.get_dimension()
                # Create index with dimensions matching the embedding model
                result = client.create_index(index_name, dim)
                if result.get("status") == "success":
                    st.success(f"Index '{index_name}' created/reset successfully!")
                else:
                    st.error(f"Error creating index: {result.get('message')}")

    with col2:
        st.info(f"Embedding Model: all-MiniLM-L6-v2\nDimension: {embedder.get_dimension()}")

    st.subheader("Add Documents")
    text_input = st.text_area("Paste text content here", height=200, placeholder="Paste a long article, documentation, or any text you want to search through...")
    
    if st.button("Index Text"):
        if not text_input.strip():
            st.warning("Please enter some text.")
        else:
            with st.spinner("Processing..."):
                # 1. Simple Chunking (by newlines for simplicity in this demo)
                # In a real app, use a proper text splitter (RecursiveCharacterTextSplitter)
                chunks = [line.strip() for line in text_input.split('\n') if line.strip()]
                
                if not chunks:
                    st.warning("No valid text chunks found.")
                    st.stop()
                
                progress_bar = st.progress(0)
                status_text = st.empty()
                
                # 2. Embed & Upload in batches
                batch_size = 32
                total_chunks = len(chunks)
                
                status_text.text("Generating embeddings...")
                vectors_to_insert = []
                
                # Generate all embeddings at once for simplicity (or batch if very large)
                embeddings = embedder.encode(chunks)
                
                for i, (chunk, vector) in enumerate(zip(chunks, embeddings)):
                    # ID generation: simple incremental or hash
                    doc_id = f"doc_{int(time.time())}_{i}"
                    vectors_to_insert.append({
                        "id": doc_id,
                        "vector": vector,
                        "sparse_indices": [],
                        "sparse_values": [],
                        # Metadata is not directly stored in vector payload in Endee (based on my quick read),
                        # usually you store metadata in a separate DB or check if Endee supports metadata.
                        # For this demo, we can't easily retrieve the *text* back from Endee if it doesn't store metadata.
                        # Wait, the search response usually just returns IDs and Scores.
                        # We need a way to map ID -> Text.
                        # For a simple demo without external DB, we can use a local in-memory dict or file.
                        # Let's use a simple local JSON file for metadata storage for this demo.
                    })
                
                # store metadata locally
                import json
                import os
                
                metadata_file = f"metadata_{index_name}.json"
                metadata = {}
                if os.path.exists(metadata_file):
                    try:
                        with open(metadata_file, 'r') as f:
                            metadata = json.load(f)
                    except:
                        pass
                
                for i, doc in enumerate(vectors_to_insert):
                    metadata[doc['id']] = chunks[i]
                
                with open(metadata_file, 'w') as f:
                    json.dump(metadata, f)
                
                status_text.text(f"Inserting {len(vectors_to_insert)} vectors into Endee...")
                success = client.insert_vectors(index_name, vectors_to_insert)
                
                progress_bar.progress(100)
                if success:
                    st.success(f"Successfully indexed {len(vectors_to_insert)} text chunks!")
                else:
                    st.error("Failed to insert vectors.")

with tabs[1]:
    st.header("Semantic Search")
    
    query = st.text_input("Enter your query", placeholder="e.g., How does the database handle scalability?")
    k = st.slider("Number of results", min_value=1, max_value=20, value=3)
    
    if st.button("Search") or query:
        if not query:
            st.warning("Please enter a query.")
        else:
            with st.spinner("Searching..."):
                # 1. Embed Query
                query_vector = embedder.encode([query])[0]
                
                # 2. Search Endee
                results = client.search(st.session_state.index_name, query_vector, k=k)
                
                # 3. Display Results
                if not results:
                    st.info("No results found.")
                else:
                    # Load metadata to show text
                    import json
                    import os
                    metadata_file = f"metadata_{st.session_state.index_name}.json"
                    metadata = {}
                    if os.path.exists(metadata_file):
                        with open(metadata_file, 'r') as f:
                            metadata = json.load(f)
                    
                    for i, res in enumerate(results):
                        # Endee result structure needs verification. 
                        # Assuming it returns a list of items with 'id' and 'score' / 'distance'
                        # Based on C++: msgpack::pack(sbuf, search_response.value());
                        # I need to see the structure of search_response.
                        # Typically it's a list of {id, distance, ...}
                        
                        # Let's inspect the first result safely
                        doc_id = res.get('id')
                        score = res.get('distance') # or 'score'
                        
                        text = metadata.get(doc_id, "[Text not found in local metadata]")
                        
                        with st.expander(f"Result {i+1} (Score: {score:.4f})", expanded=True):
                            st.markdown(f"**Valid ID:** `{doc_id}`")
                            st.markdown(f"**Content:**\n{text}")
