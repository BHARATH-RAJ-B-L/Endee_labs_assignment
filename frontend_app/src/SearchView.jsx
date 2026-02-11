import React, { useState } from 'react';
import { Search, Loader2, FileText, ChevronRight, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { search } from './api';

export default function SearchView() {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!query.trim()) return;

        setLoading(true);
        setSearched(true);
        try {
            const res = await search(query);
            setResults(res);
        } catch (e) {
            console.error(e);
            setResults([]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto min-h-full flex flex-col">
            <div className={`transition-all duration-500 ease-out flex-1 flex flex-col justify-center ${searched ? 'flex-none min-h-[auto] mb-12' : 'min-h-[60vh]'}`}>

                <div className="text-center mb-8 space-y-2">
                    {!searched && (
                        <motion.h1
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-white/80 to-white/50"
                        >
                            What are you looking for?
                        </motion.h1>
                    )}
                </div>

                <form onSubmit={handleSearch} className="relative max-w-2xl mx-auto w-full group">
                    <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-accent/20 rounded-2xl blur-xl group-hover:blur-2xl transition-all opacity-0 group-hover:opacity-100 duration-500" />
                    <div className="relative glass rounded-2xl flex items-center p-2 focus-within:ring-2 focus-within:ring-primary/50 transition-all shadow-2xl">
                        <Search className="w-6 h-6 text-muted ml-4" />
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search across your documents..."
                            className="w-full bg-transparent border-none focus:ring-0 text-lg px-4 py-3 text-white placeholder:text-muted/50"
                        />
                        <button
                            type="submit"
                            disabled={loading || !query.trim()}
                            className="px-6 py-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-white font-medium transition-colors disabled:opacity-50"
                        >
                            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ChevronRight className="w-5 h-5" />}
                        </button>
                    </div>
                </form>
            </div>

            <div className="space-y-6 pb-20">
                {searched && !loading && results.length === 0 && (
                    <div className="text-center text-muted">No results found.</div>
                )}

                <AnimatePresence>
                    {results.map((result, i) => (
                        <motion.div
                            key={result.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className="glass rounded-xl p-6 border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all group"
                        >
                            <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center gap-2 text-sm text-primary font-medium">
                                    <FileText className="w-4 h-4" />
                                    <span>Document Chunk</span>
                                </div>
                                <div className="flex items-center gap-1 text-xs text-muted bg-white/5 px-2 py-1 rounded-full">
                                    <Zap className="w-3 h-3 text-yellow-500" />
                                    Test Score: {result.score.toFixed(4)}
                                </div>
                            </div>

                            <p className="text-text/90 leading-relaxed font-light">
                                {result.content}
                            </p>

                            {/* Metadata if available */}
                            {result.metadata && Object.keys(result.metadata).length > 0 && (
                                <div className="mt-4 pt-4 border-t border-white/5 flex gap-4 text-xs text-muted">
                                    {Object.entries(result.metadata).map(([k, v]) => (
                                        <span key={k}>{k}: {v}</span>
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
