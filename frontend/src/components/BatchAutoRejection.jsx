import React, { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { AlertTriangle, CheckCircle, XCircle, Loader2, FileText, Users } from 'lucide-react';
import { useToast } from '../hooks/useToast';
import axios from 'axios';

const BatchAutoRejection = ({ selectedDocuments, onComplete }) => {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const { toast } = useToast();

  const runBatchAutoRejection = async () => {
    if (!selectedDocuments || selectedDocuments.length === 0) {
      toast({
        title: "No Documents Selected",
        description: "Please select documents to process",
        variant: "destructive"
      });
      return;
    }

    try {
      setLoading(true);
      const response = await axios.post('/api/verifier/batch-auto-reject', {
        document_ids: selectedDocuments.map(doc => doc.id)
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      
      if (response.data.success) {
        setResults(response.data.data);
        if (onComplete) {
          onComplete(response.data.data);
        }
        
        toast({
          title: "Batch Auto-Rejection Complete",
          description: `${response.data.data.auto_rejected} documents auto-rejected, ${response.data.data.passed} passed checks`,
          variant: response.data.data.auto_rejected > 0 ? "default" : "default"
        });
      }
    } catch (error) {
      console.error('Failed to run batch auto-rejection:', error);
      toast({
        title: "Error",
        description: "Failed to run batch auto-rejection",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getResultStatusIcon = (result) => {
    if (result.auto_rejected) {
      return <XCircle className="h-4 w-4 text-red-500" />;
    }
    return <CheckCircle className="h-4 w-4 text-green-500" />;
  };

  const getResultStatusColor = (result) => {
    if (result.auto_rejected) {
      return 'text-red-600';
    }
    return 'text-green-600';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Batch Auto-Rejection
        </CardTitle>
        <CardDescription>
          Automatically reject multiple documents based on OCR and KYC form analysis
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Selected Documents Summary */}
        <div className="bg-gray-50 p-3 rounded-lg">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Selected Documents</span>
            <Badge variant="outline">{selectedDocuments?.length || 0}</Badge>
          </div>
          {selectedDocuments && selectedDocuments.length > 0 && (
            <div className="mt-2 space-y-1">
              {selectedDocuments.slice(0, 3).map((doc, index) => (
                <div key={index} className="flex items-center gap-2 text-xs">
                  <FileText className="h-3 w-3 text-gray-500" />
                  <span className="capitalize">{doc.document_type}</span>
                  <span className="text-gray-500">-</span>
                  <span className="text-gray-600">{doc.customer_name}</span>
                </div>
              ))}
              {selectedDocuments.length > 3 && (
                <div className="text-xs text-gray-500">
                  +{selectedDocuments.length - 3} more documents
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action Button */}
        <Button 
          onClick={runBatchAutoRejection} 
          disabled={loading || !selectedDocuments || selectedDocuments.length === 0}
          className="w-full"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <AlertTriangle className="h-4 w-4 mr-2" />
              Run Batch Auto-Rejection
            </>
          )}
        </Button>

        {/* Results */}
        {results && (
          <div className="space-y-4">
            <div className="border-t pt-4">
              <h4 className="font-medium text-sm mb-3">Results Summary</h4>
              
              {/* Summary Stats */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="text-center p-2 bg-gray-50 rounded">
                  <div className="text-lg font-bold text-blue-600">{results.total_processed}</div>
                  <div className="text-xs text-gray-500">Total</div>
                </div>
                <div className="text-center p-2 bg-red-50 rounded">
                  <div className="text-lg font-bold text-red-600">{results.auto_rejected}</div>
                  <div className="text-xs text-gray-500">Auto-Rejected</div>
                </div>
                <div className="text-center p-2 bg-green-50 rounded">
                  <div className="text-lg font-bold text-green-600">{results.passed}</div>
                  <div className="text-xs text-gray-500">Passed</div>
                </div>
              </div>

              {/* Detailed Results */}
              <div className="space-y-2">
                <h5 className="font-medium text-xs text-gray-600">Individual Results:</h5>
                {results.results.map((result, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded text-sm">
                    <div className="flex items-center gap-2">
                      {getResultStatusIcon(result)}
                      <span>Document #{result.document_id}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-medium ${getResultStatusColor(result)}`}>
                        {result.auto_rejected ? 'Auto-Rejected' : 'Passed'}
                      </span>
                      {result.confidence && (
                        <Badge variant="outline" className="text-xs">
                          {Math.round(result.confidence)}%
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Rejection Reasons */}
              {results.results.some(r => r.auto_rejected && r.reason) && (
                <div className="mt-4">
                  <h5 className="font-medium text-xs text-gray-600 mb-2">Rejection Reasons:</h5>
                  <div className="space-y-1">
                    {results.results
                      .filter(r => r.auto_rejected && r.reason)
                      .map((result, index) => (
                        <div key={index} className="text-xs text-red-600 bg-red-50 p-2 rounded">
                          <span className="font-medium">Document #{result.document_id}:</span> {result.reason}
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Warning */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
            <div className="text-xs text-yellow-800">
              <p className="font-medium">Warning:</p>
              <p>Auto-rejection will permanently reject documents based on OCR analysis and KYC form comparison. This action cannot be undone.</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default BatchAutoRejection; 