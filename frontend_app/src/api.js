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

export async function ingestDocuments(files) {
    const formData = new FormData();
    for (const file of files) {
        formData.append("files", file);
    }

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

export async function getDocuments() {
    try {
        const res = await fetch(`${API_BASE}/documents`);
        const data = await res.json();
        return data.documents || [];
    } catch (e) {
        console.error("Failed to fetch documents:", e);
        return [];
    }
}
