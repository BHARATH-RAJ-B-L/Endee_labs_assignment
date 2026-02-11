import React, { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ingestDocument } from './api';

export default function IngestionView() {
    const [file, setFile] = useState(null);
    const [status, setStatus] = useState('idle'); // idle, uploading, success, error
    const [message, setMessage] = useState('');
    const fileInputRef = useRef(null);

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setStatus('idle');
            setMessage('');
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            setFile(e.dataTransfer.files[0]);
            setStatus('idle');
        }
    };

    const handleUpload = async () => {
        if (!file) return;
        setStatus('uploading');
        try {
            const res = await ingestDocument(file);
            setStatus('success');
            setMessage(`Successfully indexed ${res.chunks_count} chunks from ${res.filename}`);
        } catch (e) {
            setStatus('error');
            setMessage(e.message || "Upload failed");
        }
    };

    return (
        <div className="max-w-3xl mx-auto space-y-8">
            <div>
                <h1 className="text-3xl font-bold mb-2">Ingest Documents</h1>
                <p className="text-muted">Upload PDFs to index them for semantic search.</p>
            </div>

            <div className="grid gap-6">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass rounded-2xl p-8 border border-white/10 relative overflow-hidden group"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleDrop}
                >
                    {/* Scanning Animation */}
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
                                {file ? file.name : "Drag & drop your PDF here"}
                            </h3>
                            <p className="text-sm text-muted">
                                {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : "or click to browse files"}
                            </p>
                        </div>

                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            accept="application/pdf"
                            className="hidden"
                        />

                        {!file && (
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="px-6 py-2 rounded-lg bg-surface hover:bg-white/5 border border-white/10 text-sm font-medium transition-colors"
                            >
                                Browse Files
                            </button>
                        )}

                        {file && status !== 'uploading' && status !== 'success' && (
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setFile(null)}
                                    className="px-4 py-2 text-sm text-muted hover:text-white transition-colors"
                                >
                                    Clear
                                </button>
                                <button
                                    onClick={handleUpload}
                                    className="px-6 py-2 rounded-lg bg-primary hover:bg-primary/90 text-white text-sm font-medium shadow-lg shadow-primary/20 transition-all hover:scale-105 active:scale-95"
                                >
                                    Start Ingestion
                                </button>
                            </div>
                        )}
                    </div>
                </motion.div>

                {/* Status Messages */}
                <AnimatePresence>
                    {status === 'uploading' && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="glass rounded-xl p-4 flex items-center gap-3 text-primary"
                        >
                            <Loader2 className="w-5 h-5 animate-spin" />
                            <span>Extracting text and generating embeddings...</span>
                        </motion.div>
                    )}

                    {status === 'success' && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="bg-green-500/10 border border-green-500/20 rounded-xl p-4 flex items-center gap-3 text-green-400"
                        >
                            <CheckCircle className="w-5 h-5" />
                            <span>{message}</span>
                        </motion.div>
                    )}

                    {status === 'error' && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-center gap-3 text-red-400"
                        >
                            <AlertCircle className="w-5 h-5" />
                            <span>{message}</span>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
