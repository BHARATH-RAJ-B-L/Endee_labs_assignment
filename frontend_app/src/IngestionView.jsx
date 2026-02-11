import React, { useState, useRef } from 'react';
import { Upload, CheckCircle, AlertCircle, Loader2, FileText, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ingestDocuments } from './api';

export default function IngestionView() {
    const [files, setFiles] = useState([]);
    const [status, setStatus] = useState('idle');
    const [results, setResults] = useState([]);
    const fileInputRef = useRef(null);

    const handleFileChange = (e) => {
        if (e.target.files) {
            setFiles(prev => [...prev, ...Array.from(e.target.files)]);
            setStatus('idle');
            setResults([]);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        if (e.dataTransfer.files) {
            setFiles(prev => [...prev, ...Array.from(e.dataTransfer.files)]);
            setStatus('idle');
        }
    };

    const removeFile = (index) => {
        setFiles(prev => prev.filter((_, i) => i !== index));
    };

    const handleUpload = async () => {
        if (files.length === 0) return;
        setStatus('uploading');
        try {
            const res = await ingestDocuments(files);
            setStatus('success');
            setResults(res.results || []);
            setFiles([]);
        } catch (e) {
            setStatus('error');
            setResults([{ filename: 'upload', status: 'error', detail: e.message }]);
        }
    };

    const totalSize = files.reduce((acc, f) => acc + f.size, 0);

    return (
        <div className="max-w-3xl mx-auto space-y-8">
            <div>
                <h1 className="text-3xl font-bold mb-2">Ingest Documents</h1>
                <p className="text-muted">Upload one or more PDFs to index them for semantic search.</p>
            </div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass rounded-2xl p-8 border border-white/10 relative overflow-hidden"
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
            >
                {status === 'uploading' && (
                    <motion.div
                        className="absolute inset-0 bg-gradient-to-b from-primary/5 via-primary/10 to-transparent z-0 pointer-events-none"
                        initial={{ top: '-100%' }}
                        animate={{ top: '100%' }}
                        transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                    />
                )}

                <div className="relative z-10 flex flex-col items-center justify-center text-center space-y-4">
                    <div className={`p-4 rounded-full bg-surface border border-white/5 shadow-2xl transition-all duration-500 ${status === 'uploading' ? 'scale-110 border-primary/50 shadow-primary/20' : ''}`}>
                        <Upload className={`w-8 h-8 ${status === 'uploading' ? 'text-primary' : 'text-muted'}`} />
                    </div>

                    <div className="space-y-2">
                        <h3 className="text-lg font-medium">
                            {files.length > 0 ? `${files.length} file${files.length > 1 ? 's' : ''} selected` : "Drag & drop your PDFs here"}
                        </h3>
                        <p className="text-sm text-muted">
                            {files.length > 0 ? `Total: ${(totalSize / 1024 / 1024).toFixed(2)} MB` : "or click to browse files — supports multiple files"}
                        </p>
                    </div>

                    <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="application/pdf" multiple className="hidden" />

                    {files.length === 0 && (
                        <button onClick={() => fileInputRef.current?.click()} className="px-6 py-2 rounded-lg bg-surface hover:bg-white/5 border border-white/10 text-sm font-medium transition-colors">
                            Browse Files
                        </button>
                    )}
                </div>
            </motion.div>

            {/* File list */}
            {files.length > 0 && status !== 'uploading' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                    {files.map((file, i) => (
                        <div key={i} className="glass rounded-xl p-3 flex items-center gap-3 border border-white/5">
                            <FileText className="w-5 h-5 text-primary flex-shrink-0" />
                            <span className="flex-1 truncate text-sm">{file.name}</span>
                            <span className="text-xs text-muted">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                            <button onClick={() => removeFile(i)} className="text-muted hover:text-red-400 transition-colors"><X className="w-4 h-4" /></button>
                        </div>
                    ))}

                    <div className="flex gap-3 justify-end">
                        <button onClick={() => fileInputRef.current?.click()} className="px-4 py-2 text-sm text-muted hover:text-white transition-colors">
                            + Add More
                        </button>
                        <button onClick={() => setFiles([])} className="px-4 py-2 text-sm text-muted hover:text-white transition-colors">
                            Clear All
                        </button>
                        <button onClick={handleUpload} className="px-6 py-2 rounded-lg bg-primary hover:bg-primary/90 text-white text-sm font-medium shadow-lg shadow-primary/20 transition-all hover:scale-105 active:scale-95">
                            Start Ingestion ({files.length} file{files.length > 1 ? 's' : ''})
                        </button>
                    </div>
                </motion.div>
            )}

            {/* Status */}
            <AnimatePresence>
                {status === 'uploading' && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="glass rounded-xl p-4 flex items-center gap-3 text-primary">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Processing {files.length} file{files.length > 1 ? 's' : ''}… Extracting text and generating embeddings.</span>
                    </motion.div>
                )}

                {status === 'success' && results.length > 0 && (
                    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-2">
                        {results.map((r, i) => (
                            <div key={i} className={`rounded-xl p-4 flex items-center gap-3 ${r.status === 'success' ? 'bg-green-500/10 border border-green-500/20 text-green-400' : 'bg-red-500/10 border border-red-500/20 text-red-400'}`}>
                                {r.status === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                                <span>{r.filename}: {r.status === 'success' ? `${r.chunks_count} chunks indexed` : r.detail}</span>
                            </div>
                        ))}
                    </motion.div>
                )}

                {status === 'error' && results.length > 0 && (
                    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-center gap-3 text-red-400">
                        <AlertCircle className="w-5 h-5" />
                        <span>{results[0]?.detail || "Upload failed"}</span>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
