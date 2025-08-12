import React, { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { AlertTriangle, CheckCircle, XCircle, Info, FileText, User, Calendar, Hash } from 'lucide-react';
import { useToast } from '../hooks/useToast';
import { useAuthStore } from '../stores/authStore';
import axios from 'axios';

const AutoRejectionAnalysis = ({ documentId, onAnalysisComplete }) => {
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const { toast } = useToast();
  const { token } = useAuthStore();
  
  console.log('AutoRejectionAnalysis component rendered with documentId:', documentId);

  const analyzeDocument = async () => {
    try {
      setLoading(true);
      console.log('Starting auto-rejection analysis for document:', documentId);
      
      console.log('Token available:', !!token);
      
      const response = await axios.post(`/api/verifier/documents/${documentId}/analyze-auto-rejection`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      console.log('Analysis response:', response.data);
      
      if (response.data.success) {
        setAnalysis(response.data.data.analysis);
        if (onAnalysisComplete) {
          onAnalysisComplete(response.data.data.analysis);
        }
      }
    } catch (error) {
      console.error('Failed to analyze document:', error);
      console.error('Error details:', error.response?.data);
      toast({
        title: "Error",
        description: `Failed to analyze document for auto-rejection: ${error.response?.data?.message || error.message}`,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getFieldStatusIcon = (fieldAnalysis) => {
    if (!fieldAnalysis.valid) {
      return <XCircle className="h-4 w-4 text-red-500" />;
    }
    if (fieldAnalysis.similarity >= 0.8) {
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    }
    if (fieldAnalysis.similarity >= 0.6) {
      return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
    }
    return <XCircle className="h-4 w-4 text-red-500" />;
  };

  const getSimilarityColor = (similarity) => {
    if (similarity >= 0.8) return 'text-green-600';
    if (similarity >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getFieldIcon = (fieldName) => {
    if (fieldName.includes('name')) return <User className="h-4 w-4" />;
    if (fieldName.includes('date')) return <Calendar className="h-4 w-4" />;
    if (fieldName.includes('number')) return <Hash className="h-4 w-4" />;
    return <FileText className="h-4 w-4" />;
  };

  if (!analysis) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Auto-Rejection Analysis
          </CardTitle>
          <CardDescription>
            Analyze document against KYC form data for automatic rejection
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded">
            <p className="text-sm text-blue-800">
              <strong>Debug Info:</strong> Document ID: {documentId}
            </p>
            <p className="text-sm text-blue-800">
              <strong>Component Status:</strong> Ready to analyze
            </p>
          </div>
          <Button 
            onClick={analyzeDocument} 
            disabled={loading}
            className="w-full"
          >
            {loading ? 'Analyzing...' : 'Run Auto-Rejection Analysis'}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5" />
          Auto-Rejection Analysis
        </CardTitle>
        <CardDescription>
          Document analysis results for automatic rejection
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Overall Status */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {analysis.should_auto_reject ? (
              <XCircle className="h-5 w-5 text-red-500" />
            ) : (
              <CheckCircle className="h-5 w-5 text-green-500" />
            )}
            <span className="font-medium">
              {analysis.should_auto_reject ? 'Should Auto-Reject' : 'Passes Auto-Rejection Checks'}
            </span>
          </div>
          <Badge variant={analysis.should_auto_reject ? 'destructive' : 'default'}>
            {Math.round(analysis.confidence)}% Confidence
          </Badge>
        </div>

        {/* Overall Score */}
        <div className="bg-gray-50 p-3 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Overall Score</span>
            <span className={`text-sm font-bold ${analysis.overall_score >= 0.7 ? 'text-green-600' : 'text-red-600'}`}>
              {Math.round(analysis.overall_score * 100)}%
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className={`h-2 rounded-full ${analysis.overall_score >= 0.7 ? 'bg-green-500' : 'bg-red-500'}`}
              style={{ width: `${analysis.overall_score * 100}%` }}
            ></div>
          </div>
        </div>

        {/* Reasons */}
        {analysis.reasons && analysis.reasons.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-medium text-sm">Rejection Reasons:</h4>
            <div className="space-y-1">
              {analysis.reasons.map((reason, index) => (
                <div key={index} className="flex items-start gap-2 text-sm">
                  <XCircle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">{reason}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Field Analysis */}
        {analysis.field_analysis && Object.keys(analysis.field_analysis).length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-sm">Field Analysis</h4>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowDetails(!showDetails)}
              >
                {showDetails ? 'Hide Details' : 'Show Details'}
              </Button>
            </div>
            
            {showDetails && (
              <div className="space-y-3">
                {Object.entries(analysis.field_analysis).map(([fieldName, fieldAnalysis]) => (
                  <div key={fieldName} className="border rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {getFieldIcon(fieldName)}
                        <span className="font-medium text-sm capitalize">
                          {fieldName.replace(/_/g, ' ')}
                        </span>
                      </div>
                      {getFieldStatusIcon(fieldAnalysis)}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-gray-500">OCR Value:</span>
                        <div className="font-mono bg-gray-100 p-1 rounded">
                          {fieldAnalysis.ocr_value || 'Not found'}
                        </div>
                      </div>
                      <div>
                        <span className="text-gray-500">Form Value:</span>
                        <div className="font-mono bg-gray-100 p-1 rounded">
                          {fieldAnalysis.form_value || 'Not found'}
                        </div>
                      </div>
                    </div>
                    
                    {fieldAnalysis.similarity !== undefined && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500">Similarity:</span>
                        <span className={`text-xs font-medium ${getSimilarityColor(fieldAnalysis.similarity)}`}>
                          {Math.round(fieldAnalysis.similarity * 100)}%
                        </span>
                      </div>
                    )}
                    
                    {fieldAnalysis.reason && (
                      <div className="text-xs text-red-600 bg-red-50 p-2 rounded">
                        {fieldAnalysis.reason}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2 pt-2">
          <Button
            onClick={analyzeDocument}
            disabled={loading}
            variant="outline"
            className="flex-1"
          >
            {loading ? 'Analyzing...' : 'Re-analyze'}
          </Button>
          {analysis.should_auto_reject && (
            <Button
              onClick={async () => {
                try {
                  setLoading(true);
                  // Call the verification endpoint with reject action
                  const response = await axios.post(`/api/verifier/documents/${documentId}/verify`, {
                    action: 'reject',
                    notes: `Auto-rejected: ${analysis.reason}`,
                    auto_rejected: true
                  }, {
                    headers: { Authorization: `Bearer ${token}` }
                  });
                  
                  if (response.data.success) {
                    toast({
                      title: "Document Auto-Rejected",
                      description: "Document has been automatically rejected based on analysis",
                      variant: "default"
                    });
                    
                    // Notify parent component
                    if (onAnalysisComplete) {
                      onAnalysisComplete(analysis);
                    }
                  }
                } catch (error) {
                  console.error('Failed to auto-reject document:', error);
                  toast({
                    title: "Error",
                    description: `Failed to auto-reject document: ${error.response?.data?.message || error.message}`,
                    variant: "destructive"
                  });
                } finally {
                  setLoading(false);
                }
              }}
              variant="destructive"
              className="flex-1"
              disabled={loading}
            >
              {loading ? 'Rejecting...' : 'Auto-Reject Document'}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default AutoRejectionAnalysis; 