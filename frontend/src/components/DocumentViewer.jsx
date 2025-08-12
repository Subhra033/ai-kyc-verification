import React, { useState, useEffect } from 'react';
import { X, Download, ZoomIn, ZoomOut, RotateCw } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

const DocumentViewer = ({ isOpen, onClose, documentId, filename, token }) => {
  const [documentUrl, setDocumentUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    if (isOpen && documentId) {
      loadDocument();
    }
  }, [isOpen, documentId]);

  const loadDocument = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`/api/documents/${documentId}/view`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!response.ok) {
        throw new Error('Failed to load document');
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setDocumentUrl(url);
    } catch (err) {
      console.error('Failed to load document:', err);
      setError('Failed to load document. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setDocumentUrl(null);
    setZoom(1);
    setRotation(0);
    setError(null);
    onClose();
  };

  const handleDownload = () => {
    if (documentUrl) {
      const link = document.createElement('a');
      link.href = documentUrl;
      link.download = filename || 'document';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.25, 0.5));
  const handleRotate = () => setRotation(prev => (prev + 90) % 360);
  const handleReset = () => {
    setZoom(1);
    setRotation(0);
  };

  const isImage = filename?.toLowerCase().match(/\.(jpg|jpeg|png|gif|bmp|webp)$/);
  const isPDF = filename?.toLowerCase().endsWith('.pdf');

  if (!isOpen) return null;

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <CardTitle className="text-lg font-semibold text-gray-900 dark:text-white truncate">
              {filename || 'Document Viewer'}
            </CardTitle>
            {loading && (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            {/* Zoom Controls */}
            <div className="flex items-center space-x-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleZoomOut}
                disabled={zoom <= 0.5}
                className="h-8 w-8 p-0"
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span className="text-sm text-gray-600 dark:text-gray-300 min-w-[3rem] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleZoomIn}
                disabled={zoom >= 3}
                className="h-8 w-8 p-0"
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
            </div>

            {/* Rotation Control */}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRotate}
              className="h-8 w-8 p-0"
            >
              <RotateCw className="h-4 w-4" />
            </Button>

            {/* Reset */}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="h-8 px-2 text-xs"
            >
              Reset
            </Button>

            {/* Download */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownload}
              disabled={!documentUrl}
              className="h-8 px-2"
            >
              <Download className="h-4 w-4 mr-1" />
              Download
            </Button>

            {/* Close */}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClose}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {loading && (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-300">Loading document...</p>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="bg-red-100 dark:bg-red-900/30 rounded-full h-12 w-12 flex items-center justify-center mx-auto mb-4">
                <X className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
              <Button onClick={loadDocument} variant="outline">
                Try Again
              </Button>
            </div>
          </div>
        )}

        {documentUrl && !loading && !error && (
          <div className="overflow-auto bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center min-h-96">
            <div 
              className="bg-white dark:bg-gray-900 shadow-lg"
              style={{
                transform: `scale(${zoom}) rotate(${rotation}deg)`,
                transition: 'transform 0.2s ease-in-out'
              }}
            >
              {isImage ? (
                <img
                  src={documentUrl}
                  alt={filename}
                  className="max-w-none"
                  style={{ maxHeight: '70vh' }}
                />
              ) : isPDF ? (
                <iframe
                  src={`${documentUrl}#toolbar=0&navpanes=0&scrollbar=0`}
                  className="w-full"
                  style={{ height: '70vh', minWidth: '600px' }}
                  title={filename}
                />
              ) : (
                <div className="p-8 text-center">
                  <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-6 mb-4">
                    <div className="text-gray-400 dark:text-gray-500 text-6xl mb-4">📄</div>
                    <p className="text-gray-600 dark:text-gray-300 mb-2">Document Preview Not Available</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">This file type cannot be previewed</p>
                  </div>
                  <Button onClick={handleDownload} variant="outline">
                    <Download className="h-4 w-4 mr-2" />
                    Download to View
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default DocumentViewer; 