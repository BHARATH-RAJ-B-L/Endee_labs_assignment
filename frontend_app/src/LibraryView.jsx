import React, { useEffect, useState } from 'react';
import { FileText, HardDrive, Layers, Clock, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import { getDocuments } from './api';

function formatBytes(bytes) {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function LibraryView() {
    const [documents, setDocuments] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchDocs = async () => {
        setLoading(true);
        const docs = await getDocuments();
        setDocuments(docs);
        setLoading(false);
    };

    useEffect(() => { fetchDocs(); }, []);

    const totalChunks = documents.reduce((acc, d) => acc + (d.chunks_count || 0), 0);
    const totalSize = documents.reduce((acc, d) => acc + (d.file_size || 0), 0);

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold mb-2">Document Library</h1>
                    <p className="text-muted">All ingested documents and their metadata.</p>
                </div>
                <button onClick={fetchDocs} className="p-2 rounded-lg bg-white/5 border border-white/10 text-muted hover:text-white transition-colors">
                    <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4">
                {[
                    { icon: FileText, label: 'Documents', value: documents.length, color: 'text-primary' },
                    { icon: Layers, label: 'Total Chunks', value: totalChunks, color: 'text-accent' },
                    { icon: HardDrive, label: 'Total Size', value: formatBytes(totalSize), color: 'text-green-400' },
                ].map(({ icon: Icon, label, value, color }, i) => (
                    <motion.div key={label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                        className="glass rounded-xl p-5 border border-white/5">
                        <Icon className={`w-5 h-5 ${color} mb-2`} />
                        <p className="text-2xl font-bold">{value}</p>
                        <p className="text-xs text-muted">{label}</p>
                    </motion.div>
                ))}
            </div>

            {/* Document table */}
            {loading ? (
                <div className="text-center text-muted py-12">Loading documents...</div>
            ) : documents.length === 0 ? (
                <div className="text-center text-muted py-12 glass rounded-xl border border-white/5 p-8">
                    <FileText className="w-12 h-12 mx-auto mb-4 text-muted/50" />
                    <p className="text-lg font-medium mb-1">No documents yet</p>
                    <p className="text-sm">Upload PDFs in the Ingestion tab to get started.</p>
                </div>
            ) : (
                <div className="glass rounded-xl border border-white/5 overflow-hidden">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-white/5 text-muted text-xs uppercase tracking-wider">
                                <th className="px-6 py-4">Filename</th>
                                <th className="px-6 py-4">Chunks</th>
                                <th className="px-6 py-4">Size</th>
                                <th className="px-6 py-4">Ingested</th>
                            </tr>
                        </thead>
                        <tbody>
                            {documents.map((doc, i) => (
                                <motion.tr key={doc.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}
                                    className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <FileText className="w-4 h-4 text-primary flex-shrink-0" />
                                            <span className="font-medium truncate max-w-[200px]">{doc.filename}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="bg-accent/10 text-accent text-xs font-medium px-2 py-1 rounded-full">{doc.chunks_count}</span>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-muted">{formatBytes(doc.file_size)}</td>
                                    <td className="px-6 py-4 text-sm text-muted">
                                        <div className="flex items-center gap-1.5">
                                            <Clock className="w-3.5 h-3.5" />
                                            {formatDate(doc.ingested_at)}
                                        </div>
                                    </td>
                                </motion.tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
