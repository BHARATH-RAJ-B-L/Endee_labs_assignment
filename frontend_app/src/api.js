const API_BASE = "http://localhost:8000/api";

export async function healthCheck() {
    try {
        const res = await fetch(`${API_BASE}/health`);
        return await res.json();
    } catch (e) {
        console.error("Health check failed:", e);
        return { status: "error" };
    }
}

export async function ingestDocument(file) {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`${API_BASE}/ingest`, {
        method: "POST",
        body: formData,
    });

    if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Ingestion failed");
    }
    return await res.json();
}

export async function search(query, topK = 5) {
    const res = await fetch(`${API_BASE}/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, top_k: topK }),
    });

    if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Search failed");
    }
    return await res.json();
}
