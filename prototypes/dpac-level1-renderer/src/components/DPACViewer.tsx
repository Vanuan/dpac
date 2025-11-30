// src/components/DPACViewer.tsx
import React, { useEffect, useRef, useState } from 'react';
import { DPACRenderer } from '../lib/renderer';
import type { DPACDocument } from '../lib/types';

interface DPACViewerProps {
  document: DPACDocument;
  className?: string;
  onLoadingChange?: (loading: boolean) => void;
  onError?: (error: Error) => void;
}

export const DPACViewer: React.FC<DPACViewerProps> = ({ 
  document, 
  className,
  onLoadingChange,
  onError 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<DPACRenderer>();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!canvasRef.current) return;

    const renderDocument = async () => {
      setIsLoading(true);
      onLoadingChange?.(true);

      try {
        if (!rendererRef.current) {
          rendererRef.current = new DPACRenderer(canvasRef.current!);
        }

        await rendererRef.current.render(document);
      } catch (error) {
        console.error('Failed to render document:', error);
        onError?.(error as Error);
      } finally {
        setIsLoading(false);
        onLoadingChange?.(false);
      }
    };

    renderDocument();
  }, [document, onLoadingChange, onError]);

  return (
    <div className={`relative ${className}`}>
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 bg-opacity-50">
          <div className="text-gray-600">Rendering...</div>
        </div>
      )}
      <canvas 
        ref={canvasRef}
        className="block"
        style={{ 
          maxWidth: '100%',
          height: 'auto'
        }}
      />
    </div>
  );
};
