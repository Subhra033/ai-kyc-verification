import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { 
  FileText, 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertTriangle,
  Eye,
  Download,
  RefreshCw,
  Info,
  TrendingUp
} from 'lucide-react';
import { useToast } from '../hooks/useToast';
import { useAuthStore } from '../stores/authStore';
import RejectionReasonDisplay from '../components/RejectionReasonDisplay';
import axios from 'axios';

const DocumentStatus = () => {
  const { toast } = useToast();
  const { token } = useAuthStore();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    approved: 0,
    rejected: 0,
    pending: 0
  });

  const fetchDocuments = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/documents/my-documents', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        const docs = response.data.data?.documents || response.data.data || [];
        setDocuments(docs);
        
        // Calculate stats
        const stats = {
          total: docs.length,
                  approved: docs.filter(d => d.status === 'approved').length,
        rejected: docs.filter(d => d.status === 'rejected').length,
        pending: docs.filter(d => !d.status || d.status === 'pending').length
        };
        setStats(stats);
      }
    } catch (error) {
      console.error('Failed to fetch documents:', error);
      toast({
        title: "Error",
        description: "Failed to load document status",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [token, toast]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleViewDocument = async (documentId) => {
    try {
      const response = await axios.get(`/api/documents/${documentId}/view`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });

      const blob = new Blob([response.data], { type: response.headers['content-type'] });
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (error) {
      console.error('Failed to view document:', error);
      toast({
        title: "Error",
        description: "Failed to open document",
        variant: "destructive"
      });
    }
  };

  const handleDownloadDocument = async (documentId, filename) => {
    try {
      const response = await axios.get(`/api/documents/${documentId}/download`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });

      const blob = new Blob([response.data], { type: response.headers['content-type'] });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to download document:', error);
      toast({
        title: "Error",
        description: "Failed to download document",
        variant: "destructive"
      });
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'rejected':
        return <XCircle className="h-5 w-5 text-red-600" />;
      case 'pending':
        return <Clock className="h-5 w-5 text-yellow-600" />;
      default:
        return <FileText className="h-5 w-5 text-gray-600" />;
    }
  };

  const getDocumentTypeIcon = (type) => {
    switch (type) {
      case 'pan':
        return '🆔';
      case 'passport':
        return '📘';
      case 'aadhar':
        return '🆔';
      case 'driving_license':
        return '🚗';
      default:
        return '📄';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Document Status</h1>
              <p className="text-gray-600 dark:text-gray-300">Track the verification status of your uploaded documents</p>
            </div>
            <Button
              variant="outline"
              onClick={fetchDocuments}
              disabled={loading}
              className="flex items-center space-x-2"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <FileText className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Total Documents</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {loading ? '...' : stats.total}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-green-100 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Approved</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {loading ? '...' : stats.approved}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-red-100 rounded-lg">
                  <XCircle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Rejected</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {loading ? '...' : stats.rejected}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <Clock className="h-5 w-5 text-yellow-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Pending</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {loading ? '...' : stats.pending}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Documents List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <TrendingUp className="h-5 w-5" />
              <span>Document Verification Status</span>
            </CardTitle>
            <CardDescription>
              Detailed status of all your uploaded documents
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-12">
                <RefreshCw className="h-8 w-8 text-gray-400 dark:text-gray-500 mx-auto animate-spin mb-4" />
                <p className="text-gray-500 dark:text-gray-400">Loading document status...</p>
              </div>
            ) : documents.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No Documents Found</h3>
                <p className="text-gray-600 dark:text-gray-300">You haven't uploaded any documents yet.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {documents.map((doc) => (
                  <div key={doc.id} className="border rounded-lg overflow-hidden">
                    {/* Document Header */}
                    <div className="flex items-center justify-between p-6 bg-gray-50 dark:bg-gray-800">
                      <div className="flex items-center space-x-4">
                        <span className="text-2xl">{getDocumentTypeIcon(doc.document_type)}</span>
                        <div>
                          <h3 className="font-semibold text-gray-900 dark:text-white">{doc.original_filename}</h3>
                          <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400 mt-1">
                            <span className="capitalize">{doc.document_type}</span>
                            <span>•</span>
                            <span>Uploaded {new Date(doc.created_at).toLocaleDateString()}</span>
                            {doc.match_score && (
                              <>
                                <span>•</span>
                                <span>Match Score: {doc.match_score}%</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Badge className={getStatusColor(doc.status)}>
                          {doc.status || 'pending'}
                        </Badge>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewDocument(doc.id)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownloadDocument(doc.id, doc.original_filename)}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Status Details */}
                    <div className="p-6">
                      {doc.status === 'rejected' && (
                        <RejectionReasonDisplay
                          verificationNotes={doc.verification_notes}
                          matchScore={doc.match_score}
                          reviewedAt={doc.updated_at}
                        />
                      )}

                      {doc.status === 'approved' && (
                        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                          <div className="flex items-start space-x-3">
                            <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                            <div className="flex-1">
                              <h4 className="font-medium text-green-900 mb-2">Document Approved</h4>
                              {doc.verification_notes && (
                                <p className="text-green-700 mb-3">{doc.verification_notes}</p>
                              )}
                              <div className="flex items-center space-x-4 text-sm text-green-600">
                                {doc.match_score && (
                                  <span>Match Score: {doc.match_score}%</span>
                                )}
                                <span>•</span>
                                <span>Approved on {new Date(doc.updated_at).toLocaleDateString()}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {(!doc.status || doc.status === 'pending') && (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                          <div className="flex items-start space-x-3">
                            <Clock className="h-5 w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                            <div className="flex-1">
                              <h4 className="font-medium text-yellow-900 mb-2">Under Review</h4>
                              <p className="text-yellow-700 mb-3">
                                Your document is currently being reviewed by our verification team. 
                                This process usually takes 1-2 business days.
                              </p>
                              <div className="flex items-center space-x-4 text-sm text-yellow-600">
                                <span>Uploaded on {new Date(doc.created_at).toLocaleDateString()}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Help Section */}
        <Card className="mt-8">
          <CardContent className="p-6">
            <div className="flex items-start space-x-4">
              <div className="p-2 bg-blue-100 rounded-full">
                <Info className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Need Help?</h3>
                <p className="text-sm text-gray-600 mb-3">
                  If your document was rejected, please review the rejection reason and upload a new, 
                  clearer version of the document. Make sure all text is clearly visible and the document 
                  is not damaged or blurry.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">Clear Images Required</Badge>
                  <Badge variant="outline">All Text Visible</Badge>
                  <Badge variant="outline">No Damage</Badge>
                  <Badge variant="outline">High Resolution</Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DocumentStatus; 