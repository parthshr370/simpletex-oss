"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { ZoomIn, ZoomOut, Download, Loader2, AlertCircle, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PDFViewerSimpleProps {
  pdfData: string; // Base64 encoded PDF
  className?: string;
}

export function PDFViewerSimple({ pdfData, className }: PDFViewerSimpleProps) {
  const [scale, setScale] = useState(1.0);
  const [isLoading, setIsLoading] = useState(true);
  const [pdfUrl, setPdfUrl] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [showFallback, setShowFallback] = useState(false);
  const embedRef = useRef<HTMLEmbedElement>(null);

  useEffect(() => {
    // Create blob URL from base64
    let url: string | null = null;
    
    try {
      if (!pdfData) {
        setError('No PDF data provided');
        setIsLoading(false);
        return;
      }

      // Log PDF data info for debugging
      console.log('PDF data received, length:', pdfData.length);

      const byteCharacters = atob(pdfData);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'application/pdf' });
      
      console.log('PDF blob created, size:', blob.size);
      
      url = URL.createObjectURL(blob);
      setPdfUrl(url);
      setError(null);
      
      // Remove automatic timeout - only show fallback on actual error
      
    } catch (err) {
      console.error('Error creating PDF blob:', err);
      setError('Failed to process PDF data');
      setIsLoading(false);
    }
    
    return () => {
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [pdfData]);

  const handleDownload = () => {
    try {
    const blob = new Blob(
      [Uint8Array.from(atob(pdfData), c => c.charCodeAt(0))], 
      { type: 'application/pdf' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'resume.pdf';
      document.body.appendChild(a);
    a.click();
      document.body.removeChild(a);
    URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download error:', err);
      alert('Failed to download PDF. Please try again.');
    }
  };

  const zoomIn = () => setScale(prevScale => Math.min(prevScale + 0.1, 2));
  const zoomOut = () => setScale(prevScale => Math.max(prevScale - 0.1, 0.5));
  const resetZoom = () => setScale(1.0);

  const handleEmbedLoad = () => {
    console.log('PDF embed loaded successfully');
    setIsLoading(false);
    setShowFallback(false);
  };

  const handleEmbedError = (e: any) => {
    console.log('PDF embed error:', e);
    // Only show fallback if there's a real error, not just a warning
    setShowFallback(true);
    setIsLoading(false);
  };

  return (
    <div className={cn("flex flex-col h-full", className)}>
      {/* Controls */}
      <div className="flex items-center justify-between p-4 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={zoomOut}
            disabled={scale <= 0.5 || showFallback}
            className="h-8 w-8"
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={resetZoom}
            disabled={showFallback}
            className="min-w-[60px]"
          >
            {Math.round(scale * 100)}%
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={zoomIn}
            disabled={scale >= 2 || showFallback}
            className="h-8 w-8"
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
        </div>


      </div>

      {/* PDF Display */}
      <div className="flex-1 overflow-auto bg-gray-100 p-4">
        {error ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center p-8 max-w-md">
              <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
              <p className="text-lg font-medium text-gray-900 mb-2">{error}</p>
              <p className="text-sm text-gray-600 mb-4">
                Please try downloading the PDF to view it on your device.
              </p>
              <Button variant="outline" onClick={handleDownload}>
                <Download className="mr-2 h-4 w-4" />
                Download PDF
              </Button>
            </div>
          </div>
        ) : showFallback ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center p-8 max-w-md bg-white rounded-lg shadow-sm">
              <FileText className="h-16 w-16 text-primary mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">PDF Preview Issue</h3>
              <p className="text-sm text-gray-600 mb-6">
                The PDF preview is having trouble loading in your browser. You can download it or try viewing it again.
              </p>
              <div className="space-y-3">
                <Button onClick={handleDownload} className="w-full">
                  <Download className="mr-2 h-4 w-4" />
                  Download Resume PDF
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setShowFallback(false);
                    setIsLoading(true);
                  }} 
                  className="w-full"
                >
                  Try Preview Again
                </Button>
                <p className="text-xs text-gray-500">
                  The PDF will open in your default PDF viewer
                </p>
              </div>
            </div>
          </div>
        ) : (
          <>
            {isLoading && (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
                  <p className="text-sm text-gray-600">Loading PDF preview...</p>
                </div>
          </div>
        )}
        {pdfUrl && (
              <div className="h-full flex flex-col">
          <div 
                  className="flex-1 flex justify-center items-start overflow-auto"
                  style={{ minHeight: '600px' }}
                >
                  <div
                    style={{ 
                      transform: `scale(${scale})`, 
                      transformOrigin: 'top center',
                      width: '100%',
                      maxWidth: '850px'
                    }}
          >
                    <embed
                      ref={embedRef}
                      src={pdfUrl}
                      type="application/pdf"
                      className="w-full bg-white shadow-lg"
              style={{ 
                        height: '1100px',
                border: 'none',
              }}
                      onLoad={handleEmbedLoad}
                      onError={handleEmbedError}
            />
          </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
} 