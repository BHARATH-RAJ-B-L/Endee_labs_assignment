import React, { useState, useMemo } from 'react';
import { Search, Loader2, FileText, ChevronRight, Zap, Download, Copy, Check, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { search } from './api';

function highlightText(text, query) {
    if (!query || !text) return text;
    const words = query.toLowerCase().split(/\s+/).filter(w => w.length > 2);
    if (words.length === 0) return text;

    const regex = new RegExp(`(${words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
    const parts = text.split(regex);

    return parts.map((part, i) =>
        words.some(w => part.toLowerCase() === w)
            ? <mark key={i} className="bg-primary/30 text-white rounded px-0.5">{part}</mark>
            : part
    );
}

export default function SearchView() {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);
    const [history, setHistory] = useState([]);
    const [copied, setCopied] = useState(false);

    const handleSearch = async (searchQuery) => {
        const q = searchQuery || query;
        if (!q.trim()) return;

        if (searchQuery) setQuery(searchQuery);

        setLoading(true);
        setSearched(true);
        try {
            const res = await search(q);
            setResults(res);
            // Add to history (dedup)
            setHistory(prev => {
                const filtered = prev.filter(h => h !== q);
                return [q, ...filtered].slice(0, 8);
            });
        } catch (e) {
            console.error(e);
            setResults([]);
        } finally {
            setLoading(false);
        }
    };

    const exportResults = () => {
        const data = JSON.stringify(results, null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `docseek-results-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const copyResults = () => {
        navigator.clipboard.writeText(JSON.stringify(results, null, 2));
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="max-w-4xl mx-auto min-h-full flex flex-col">
            <div className={`transition-all duration-500 ease-out flex-1 flex flex-col justify-center ${searched ? 'flex-none min-h-[auto] mb-8' : 'min-h-[60vh]'}`}>
                <div className="text-center mb-8 space-y-2">
                    {!searched && (
                        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-white/80 to-white/50">
                            What are you looking for?
                        </motion.h1>
                    )}
                </div>

                <form onSubmit={(e) => { e.preventDefault(); handleSearch(); }} className="relative max-w-2xl mx-auto w-full group">
                    <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-accent/20 rounded-2xl blur-xl group-hover:blur-2xl transition-all opacity-0 group-hover:opacity-100 duration-500" />
                    <div className="relative glass rounded-2xl flex items-center p-2 focus-within:ring-2 focus-within:ring-primary/50 transition-all shadow-2xl">
                        <Search className="w-6 h-6 text-muted ml-4" />
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search across your documents..."
                            className="w-full bg-transparent border-none focus:ring-0 text-lg px-4 py-3 text-white placeholder:text-muted/50 outline-none"
                        />
                        <button type="submit" disabled={loading || !query.trim()} className="px-6 py-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-white font-medium transition-colors disabled:opacity-50">
                            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ChevronRight className="w-5 h-5" />}
                        </button>
                    </div>
                </form>

                {/* Search history chips */}
                {history.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-4 justify-center max-w-2xl mx-auto">
                        <Clock className="w-4 h-4 text-muted mt-1" />
                        {history.map((h, i) => (
                            <button key={i} onClick={() => handleSearch(h)} className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-muted hover:text-white hover:border-primary/30 transition-all">
                                {h}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="space-y-6 pb-20">
                {searched && !loading && results.length === 0 && (
                    <div className="text-center text-muted">No results found.</div>
                )}

                {/* Export buttons */}
                {results.length > 0 && (
                    <div className="flex justify-end gap-2">
                        <button onClick={copyResults} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-muted hover:text-white transition-colors">
                            {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                            {copied ? 'Copied!' : 'Copy JSON'}
                        </button>
                        <button onClick={exportResults} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-muted hover:text-white transition-colors">
                            <Download className="w-3.5 h-3.5" />
                            Export JSON
                        </button>
                    </div>
                )}

                <AnimatePresence>
                    {results.map((result, i) => (
                        <motion.div
                            key={result.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.08 }}
                            className="glass rounded-xl p-6 border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all group"
                        >
                            <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center gap-2 text-sm text-primary font-medium">
                                    <FileText className="w-4 h-4" />
                                    <span>{result.metadata?.filename || 'Document Chunk'}</span>
                                </div>
                                <div className="flex items-center gap-1 text-xs text-muted bg-white/5 px-2 py-1 rounded-full">
                                    <Zap className="w-3 h-3 text-yellow-500" />
                                    Score: {typeof result.score === 'number' ? result.score.toFixed(4) : result.score}
                                </div>
                            </div>

                            <p className="text-text/90 leading-relaxed font-light">
                                {highlightText(result.content, query)}
                            </p>

                            {result.metadata && Object.keys(result.metadata).length > 0 && (
                                <div className="mt-4 pt-4 border-t border-white/5 flex gap-4 text-xs text-muted">
                                    {Object.entries(result.metadata).map(([k, v]) => (
                                        <span key={k}><span className="text-white/40">{k}:</span> {v}</span>
                                    ))}
                                </div>
                            )}
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>
        </div>
    );
}
