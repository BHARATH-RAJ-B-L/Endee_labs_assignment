import React, { useState } from 'react';
import { LayoutDashboard, Upload, Search, FileText, Settings, Menu } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
    return twMerge(clsx(inputs));
}

const SidebarItem = ({ icon: Icon, label, active, onClick }) => (
    <button
        onClick={onClick}
        className={cn(
            "flex items-center gap-3 px-4 py-3 w-full rounded-xl transition-all duration-200 group",
            active
                ? "bg-primary/10 text-primary"
                : "text-muted hover:bg-white/5 hover:text-text"
        )}
    >
        <Icon className={cn("w-5 h-5", active ? "text-primary" : "text-muted group-hover:text-text")} />
        <span className="font-medium">{label}</span>
        {active && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary shadow-lg shadow-primary/50" />}
    </button>
);

export default function Layout({ children, activeTab, setActiveTab }) {
    return (
        <div className="flex bg-background text-text min-h-screen overflow-hidden selection:bg-primary/30">
            {/* Sidebar */}
            <aside className="w-64 border-r border-border bg-surface/50 backdrop-blur-xl flex flex-col p-4 hidden md:flex">
                <div className="flex items-center gap-2 px-4 py-4 mb-8">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary to-accent flex items-center justify-center">
                        <LayoutDashboard className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/70">
                        ResearchMind
                    </span>
                </div>

                <div className="space-y-2 flex-1">
                    <SidebarItem
                        icon={Upload}
                        label="Ingestion"
                        active={activeTab === 'ingestion'}
                        onClick={() => setActiveTab('ingestion')}
                    />
                    <SidebarItem
                        icon={Search}
                        label="Semantic Search"
                        active={activeTab === 'search'}
                        onClick={() => setActiveTab('search')}
                    />
                </div>

                <div className="mt-auto pt-8 border-t border-border">
                    <div className="px-4 py-3 bg-white/5 rounded-xl border border-white/5">
                        <p className="text-xs text-muted mb-1">Status</p>
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                            <span className="text-sm font-medium">System Online</span>
                        </div>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 relative overflow-y-auto">
                <div className="absolute inset-0 bg-gradient-to-tr from-primary/5 via-transparent to-accent/5 pointer-events-none" />
                <div className="max-w-5xl mx-auto p-8 relative z-10">
                    {children}
                </div>
            </main>
        </div>
    );
}
