import React, { useState, useEffect } from 'react';
import Layout from './Layout';
import IngestionView from './IngestionView';
import SearchView from './SearchView';
import LibraryView from './LibraryView';
import { healthCheck } from './api';

function App() {
  const [activeTab, setActiveTab] = useState('ingestion');
  const [backendStatus, setBackendStatus] = useState(false);

  useEffect(() => {
    healthCheck().then(res => {
      if (res.status === 'ok') setBackendStatus(true);
    });
  }, []);

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      {!backendStatus && (
        <div className="mb-6 mx-auto max-w-lg bg-yellow-500/10 border border-yellow-500/20 text-yellow-200 p-4 rounded-xl flex items-center justify-center gap-2">
          <span>⚠️ Connecting to backend...</span>
        </div>
      )}

      {activeTab === 'ingestion' && <IngestionView />}
      {activeTab === 'search' && <SearchView />}
      {activeTab === 'library' && <LibraryView />}
    </Layout>
  );
}

export default App;
