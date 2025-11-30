// src/App.tsx
import React, { useState } from 'react';
import { DPACViewer } from './components/DPACViewer';
import { MultiPageViewer } from './components/MultiPageViewer';
import { simpleDocument, multiPageDocument, offlineDocument } from './examples/sample-documents';
import './App.css';

function App() {
  const [currentDoc, setCurrentDoc] = useState(simpleDocument);
  const [currentPage, setCurrentPage] = useState(0);

  const documents = [
    { name: 'Simple Document', doc: simpleDocument, multiPage: false },
    { name: 'Multi-Page Document', doc: multiPageDocument, multiPage: true },
    { name: 'Offline Document', doc: offlineDocument, multiPage: false }
  ];

  const currentDocumentConfig = documents.find(doc => doc.doc === currentDoc);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            DPAC Renderer
          </h1>
          <p className="text-lg text-gray-600">
            A minimal document rendering engine built with Vite + TypeScript
          </p>
        </header>

        {/* Document Selector */}
        <div className="flex gap-3 mb-6 justify-center flex-wrap">
          {documents.map(({ name, doc }) => (
            <button
              key={name}
              onClick={() => {
                setCurrentDoc(doc);
                setCurrentPage(0);
              }}
              className={`px-4 py-2 rounded-lg transition-colors ${
                currentDoc === doc 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {name}
            </button>
          ))}
        </div>

        {/* Document Viewer */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          {currentDocumentConfig?.multiPage ? (
            <MultiPageViewer 
              document={currentDoc}
              onPageChange={setCurrentPage}
              className="min-h-[500px]"
            />
          ) : (
            <DPACViewer 
              document={currentDoc}
              className="mx-auto border border-gray-200 rounded-lg"
            />
          )}
        </div>

        {/* Document Info */}
        <div className="mt-6 text-center text-gray-500 text-sm">
          <p>
            <strong>Document:</strong> {currentDoc.metadata?.title || 'Untitled'} 
            {currentDoc.metadata?.author && ` • By: ${currentDoc.metadata.author}`}
          </p>
          <p>
            <strong>Pages:</strong> {currentDoc.pages.length} • 
            <strong> Current Page:</strong> {currentPage + 1} •
            <strong> Size:</strong> {currentDoc.pages[currentPage]?.width} × {currentDoc.pages[currentPage]?.height}
          </p>
        </div>
      </div>
    </div>
  );
}

export default App;
