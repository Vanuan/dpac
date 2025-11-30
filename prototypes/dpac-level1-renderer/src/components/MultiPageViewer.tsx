// src/components/MultiPageViewer.tsx
import React, { useState, useEffect } from 'react';
import { DPACRenderer } from '../lib/renderer';
import type { DPACDocument } from '../lib/types';

interface MultiPageViewerProps {
  document: DPACDocument;
  className?: string;
  onPageChange?: (page: number) => void;
}

export const MultiPageViewer: React.FC<MultiPageViewerProps> = ({ 
  document, 
  className,
  onPageChange 
}) => {
  const [currentPage, setCurrentPage] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const rendererRef = React.useRef<DPACRenderer>();

  useEffect(() => {
    if (!canvasRef.current) return;

    // Initialize renderer
    if (!rendererRef.current) {
      rendererRef.current = new DPACRenderer(canvasRef.current);
    }

    // Render current page when it changes
    renderCurrentPage();
  }, [currentPage, document]);

  const renderCurrentPage = async () => {
    if (!rendererRef.current || document.pages.length === 0) return;

    setIsLoading(true);
    setError(null);

    try {
      await rendererRef.current.renderPageByIndex(document, currentPage);
      onPageChange?.(currentPage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to render page');
      console.error('Page render error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const goToPage = (page: number) => {
    if (page >= 0 && page < document.pages.length) {
      setCurrentPage(page);
    }
  };

  const nextPage = () => {
    if (currentPage < document.pages.length - 1) {
      setCurrentPage(currentPage + 1);
    }
  };

  const prevPage = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1);
    }
  };

  if (document.pages.length === 0) {
    return (
      <div className={`flex items-center justify-center bg-gray-100 rounded-lg ${className}`}>
        <div className="text-gray-500">No pages to display</div>
      </div>
    );
  }

  return (
    <div className={`flex flex-col ${className}`}>
      {/* Page Controls */}
      <div className="flex items-center justify-between mb-4 p-3 bg-white rounded-lg shadow-sm border">
        <div className="flex items-center gap-4">
          <button
            onClick={prevPage}
            disabled={currentPage === 0}
            className="px-4 py-2 bg-blue-600 text-white rounded disabled:bg-gray-300 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors"
          >
            Previous
          </button>
          
          <span className="text-gray-700 font-medium">
            Page {currentPage + 1} of {document.pages.length}
          </span>
          
          <button
            onClick={nextPage}
            disabled={currentPage === document.pages.length - 1}
            className="px-4 py-2 bg-blue-600 text-white rounded disabled:bg-gray-300 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors"
          >
            Next
          </button>
        </div>

        {/* Page Selector */}
        <div className="flex items-center gap-2">
          <span className="text-gray-600">Go to page:</span>
          <select
            value={currentPage}
            onChange={(e) => goToPage(Number(e.target.value))}
            className="border border-gray-300 rounded px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {document.pages.map((_, index) => (
              <option key={index} value={index}>
                {index + 1}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="relative bg-white rounded-lg shadow-lg border p-4">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-80 z-10">
            <div className="text-blue-600 font-medium">Loading page {currentPage + 1}...</div>
          </div>
        )}
        
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-80 z-10">
            <div className="text-red-600 font-medium text-center">
              <div>Error rendering page:</div>
              <div className="text-sm mt-1">{error}</div>
            </div>
          </div>
        )}

        <canvas 
          ref={canvasRef}
          className="block mx-auto border border-gray-200"
          style={{ 
            maxWidth: '100%',
            height: 'auto'
          }}
        />
      </div>

      {/* Page Thumbnails (optional) */}
      {document.pages.length > 1 && (
        <div className="mt-4 flex gap-2 overflow-x-auto py-2">
          {document.pages.map((page, index) => (
            <button
              key={index}
              onClick={() => goToPage(index)}
              className={`flex-shrink-0 w-16 h-20 border-2 rounded ${
                currentPage === index 
                  ? 'border-blue-500 bg-blue-50' 
                  : 'border-gray-200 bg-white hover:border-gray-300'
              } transition-colors`}
            >
              <div className="w-full h-full flex items-center justify-center text-xs text-gray-500">
                {index + 1}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
