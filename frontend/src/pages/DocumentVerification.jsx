import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { 
  CheckCircle, 
  XCircle, 
  Eye, 
  Download, 
  RefreshCw, 
  FileText, 
  User, 
  AlertTriangle,
  Shield,
  TrendingUp,
  Clock,
  Search
} from 'lucide-react';
import { useToast } from '../hooks/useToast';
import { useAuthStore } from '../stores/authStore';
import RejectionReasons from '../components/RejectionReasons';
import DocumentViewer from '../components/DocumentViewer';
import AutoRejectionAnalysis from '../components/AutoRejectionAnalysis';
import TestAutoRejection from '../components/TestAutoRejection';
import axios from 'axios';

const DocumentVerification = () => {
  const { toast } = useToast();
  const { token } = useAuthStore();
  const [documents, setDocuments] = useState([]);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [verificationNotes, setVerificationNotes] = useState('');
  const [matchScoreThreshold, setMatchScoreThreshold] = useState(70);
  const [selectedRejectionReasons, setSelectedRejectionReasons] = useState([]);
  const [customRejectionNotes, setCustomRejectionNotes] = useState('');
  const [documentViewer, setDocumentViewer] = useState({
    isOpen: false,
    documentId: null,
    filename: null
  });
  const [confirmationModal, setConfirmationModal] = useState({
    isOpen: false,
    action: null,
    title: '',
    message: ''
  });

  // Fetch pending documents
  const fetchPendingDocuments = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/verifier/pending-documents', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setDocuments(response.data.data.documents);
      }
    } catch (error) {
      console.error('Failed to fetch pending documents:', error);
      toast({
        title: "Error",
        description: "Failed to load pending documents",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [token, toast]);

  // Fetch dashboard stats
  const fetchStats = useCallback(async () => {
    try {
      const response = await axios.get('/api/verifier/dashboard', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        const { overall_stats } = response.data.data;
        setStats({
          total: overall_stats.total_documents,
          pending: overall_stats.pending_documents,
          approved: overall_stats.approved_documents,
          rejected: overall_stats.rejected_documents
        });
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  }, [token]);

  useEffect(() => {
    fetchPendingDocuments();
    fetchStats();
  }, [fetchPendingDocuments, fetchStats]);

  // Show confirmation modal
  const showConfirmation = (action) => {
    if (!selectedDocument) return;
    
    const isApprove = action === 'approve';
    setConfirmationModal({
      isOpen: true,
      action,
      title: isApprove ? 'Approve Document' : 'Reject Document',
      message: isApprove 
        ? `Are you sure you want to approve the document "${selectedDocument.original_filename}"? This action cannot be undone.`
        : `Are you sure you want to reject the document "${selectedDocument.original_filename}"? This action cannot be undone.`
    });
  };

  // Handle document verification after confirmation
  const handleVerification = async (action) => {
    if (!selectedDocument) return;

    try {
      setVerifying(true);
      
      // Prepare notes with rejection reasons if rejecting
      let finalNotes = verificationNotes;
      if (action === 'reject' && (selectedRejectionReasons.length > 0 || customRejectionNotes)) {
        const rejectionText = selectedRejectionReasons.length > 0 
          ? `Rejection Reasons: ${selectedRejectionReasons.join(', ')}`
          : '';
        const customText = customRejectionNotes ? `Additional Notes: ${customRejectionNotes}` : '';
        finalNotes = [rejectionText, customText, verificationNotes].filter(Boolean).join('\n\n');
      }

      const response = await axios.post(`/api/verifier/documents/${selectedDocument.id}/verify`, {
        action,
        notes: finalNotes,
        match_score_threshold: matchScoreThreshold
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        toast({
          title: "Success",
          description: `Document ${action}d successfully`,
        });
        
        // Refresh data
        fetchPendingDocuments();
        fetchStats();
        setSelectedDocument(null);
        setVerificationNotes('');
        setSelectedRejectionReasons([]);
        setCustomRejectionNotes('');
        setConfirmationModal({ isOpen: false, action: null, title: '', message: '' });
      }
    } catch (error) {
      console.error('Verification failed:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Verification failed",
        variant: "destructive"
      });
    } finally {
      setVerifying(false);
    }
  };

  // Close confirmation modal
  const closeConfirmation = () => {
    setConfirmationModal({ isOpen: false, action: null, title: '', message: '' });
  };

  // View document
  const handleViewDocument = (documentId, filename) => {
    setDocumentViewer({
      isOpen: true,
      documentId,
      filename
    });
  };

  // Close document viewer
  const handleCloseDocumentViewer = () => {
    setDocumentViewer({
      isOpen: false,
      documentId: null,
      filename: null
    });
  };

  // Download document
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

  // Filter documents
  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         doc.original_filename?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         doc.document_type?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filterType === 'all' || doc.document_type === filterType;
    
    return matchesSearch && matchesFilter;
  });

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
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Document Verification</h1>
              <p className="text-gray-600 dark:text-gray-300">Review and verify uploaded KYC documents with AI-powered analysis</p>
            </div>
            <Button
              variant="outline"
              onClick={() => {
                fetchPendingDocuments();
                fetchStats();
              }}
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
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Documents</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</p>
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
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Pending</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.pending}</p>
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
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Approved</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.approved}</p>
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
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Rejected</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.rejected}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Documents List */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <FileText className="h-5 w-5" />
                  <span>Pending Documents</span>
                  <Badge className="bg-yellow-100 text-yellow-800">
                    {filteredDocuments.length}
                  </Badge>
                </CardTitle>
                <CardDescription>
                  Documents awaiting verification
                </CardDescription>
              </CardHeader>
              <CardContent>
                {/* Search and Filter */}
                <div className="space-y-4 mb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search documents..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant={filterType === 'all' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setFilterType('all')}
                    >
                      All
                    </Button>
                    <Button
                      variant={filterType === 'pan' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setFilterType('pan')}
                    >
                      PAN
                    </Button>
                    <Button
                      variant={filterType === 'aadhar' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setFilterType('aadhar')}
                    >
                      Aadhar
                    </Button>
                    <Button
                      variant={filterType === 'passport' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setFilterType('passport')}
                    >
                      Passport
                    </Button>
                  </div>
                </div>

                {/* Documents List */}
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {loading ? (
                    <div className="text-center py-8">
                      <RefreshCw className="h-8 w-8 text-gray-400 mx-auto animate-spin mb-2" />
                      <p className="text-gray-500">Loading documents...</p>
                    </div>
                  ) : filteredDocuments.length === 0 ? (
                    <div className="text-center py-8">
                      <FileText className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-gray-500">No pending documents</p>
                    </div>
                  ) : (
                    filteredDocuments.map((doc) => (
                      <div
                        key={doc.id}
                        className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                          selectedDocument?.id === doc.id
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                        onClick={() => {
                          setSelectedDocument(doc);
                          handleViewDocument(doc.id, doc.original_filename);
                        }}
                      >
                                              <div className="flex items-center space-x-3">
                        <span className="text-2xl">{getDocumentTypeIcon(doc.document_type)}</span>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-gray-900 dark:text-white truncate">
                            {doc.original_filename}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {doc.customer_name} • {doc.document_type.toUpperCase()}
                          </p>
                          <p className="text-xs text-gray-400 dark:text-gray-500">
                            {new Date(doc.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <Badge className="bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200 text-xs">
                          Pending
                        </Badge>
                      </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Document Details and Verification */}
          <div className="lg:col-span-2">
            {selectedDocument ? (
              <div className="space-y-6">
                {/* Document Header */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="text-3xl">{getDocumentTypeIcon(selectedDocument.document_type)}</span>
                        <div>
                          <CardTitle>{selectedDocument.original_filename}</CardTitle>
                          <CardDescription>
                            {selectedDocument.document_type.toUpperCase()} • {selectedDocument.customer_name}
                          </CardDescription>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownloadDocument(selectedDocument.id, selectedDocument.original_filename)}
                        >
                          <Download className="h-4 w-4 mr-1" />
                          Download
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                </Card>

                {/* Auto-Rejection Analysis */}
                {console.log('Rendering AutoRejectionAnalysis for document:', selectedDocument.id)}
                <AutoRejectionAnalysis 
                  documentId={selectedDocument.id}
                  onAnalysisComplete={(analysis) => {
                    console.log('Auto-rejection analysis completed:', analysis);
                    if (analysis.should_auto_reject) {
                      toast({
                        title: "Auto-Rejection Recommended",
                        description: `Document should be auto-rejected: ${analysis.reason}`,
                        variant: "destructive"
                      });
                    }
                  }}
                />

                {/* Document Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <User className="h-5 w-5" />
                        <span>Customer Information</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div>
                        <Label className="text-sm font-medium text-gray-600 dark:text-gray-300">Customer Name</Label>
                        <p className="text-sm text-gray-900 dark:text-white">{selectedDocument.customer_name}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-gray-600 dark:text-gray-300">Email</Label>
                        <p className="text-sm text-gray-900 dark:text-white">{selectedDocument.customer_email}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-gray-600 dark:text-gray-300">Phone</Label>
                        <p className="text-sm text-gray-900 dark:text-white">{selectedDocument.customer_phone}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-gray-600 dark:text-gray-300">Document Type</Label>
                        <Badge className="bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200">
                          {selectedDocument.document_type.toUpperCase()}
                        </Badge>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-gray-600 dark:text-gray-300">Uploaded</Label>
                        <p className="text-sm text-gray-900 dark:text-white">
                          {new Date(selectedDocument.created_at).toLocaleString()}
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <Shield className="h-5 w-5" />
                        <span>AI Analysis</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {selectedDocument.ocr_data ? (
                        <>
                          <div>
                            <Label className="text-sm font-medium text-gray-600 dark:text-gray-300">OCR Confidence</Label>
                            <div className="flex items-center space-x-2">
                              <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                <div
                                  className="bg-blue-600 h-2 rounded-full"
                                  style={{ width: `${selectedDocument.ocr_data.confidence || 0}%` }}
                                />
                              </div>
                              <span className="text-sm font-medium text-gray-900 dark:text-white">
                                {selectedDocument.ocr_data.confidence || 0}%
                              </span>
                            </div>
                          </div>
                          
                          {/* Show note if available (for PDFs with no extractable text) */}
                          {selectedDocument.ocr_data.note && (
                            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                              <div className="flex items-start space-x-2">
                                <AlertTriangle className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                                <div>
                                  <p className="text-sm font-medium text-yellow-900 mb-1">Processing Note:</p>
                                  <p className="text-sm text-yellow-700">{selectedDocument.ocr_data.note}</p>
                                  
                                  {/* Show PDF info if available */}
                                  {selectedDocument.ocr_data.pdf_info && (
                                    <div className="mt-2 pt-2 border-t border-yellow-200">
                                      <p className="text-xs text-yellow-600">
                                        <span className="font-medium">PDF Details:</span> {selectedDocument.ocr_data.pdf_info.page_count} page(s), {selectedDocument.ocr_data.pdf_info.text_length} characters
                                        {selectedDocument.ocr_data.pdf_info.error && (
                                          <span className="block mt-1">Error: {selectedDocument.ocr_data.pdf_info.error}</span>
                                        )}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}
                          
                          {/* Show extracted text if available */}
                          {selectedDocument.ocr_data.raw_text && selectedDocument.ocr_data.raw_text.trim() !== '' ? (
                            <div>
                              <Label className="text-sm font-medium text-gray-600 dark:text-gray-300">Extracted Text</Label>
                              <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded text-sm text-gray-700 dark:text-gray-200 max-h-32 overflow-y-auto">
                                {selectedDocument.ocr_data.raw_text}
                              </div>
                            </div>
                          ) : selectedDocument.ocr_data.note ? (
                            <div>
                              <Label className="text-sm font-medium text-gray-600 dark:text-gray-300">Extracted Text</Label>
                              <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded text-sm text-gray-500 dark:text-gray-400 italic">
                                No text extracted - see note above
                              </div>
                            </div>
                          ) : (
                            <div>
                              <Label className="text-sm font-medium text-gray-600 dark:text-gray-300">Extracted Text</Label>
                              <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded text-sm text-gray-500 dark:text-gray-400 italic">
                                No text extracted
                              </div>
                            </div>
                          )}
                          
                          {/* Show error if available */}
                          {selectedDocument.ocr_data.error && (
                            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                              <div className="flex items-start space-x-2">
                                <AlertTriangle className="h-4 w-4 text-red-600 mt-0.5 flex-shrink-0" />
                                <div>
                                  <p className="text-sm font-medium text-red-900 mb-1">Processing Error:</p>
                                  <p className="text-sm text-red-700">{selectedDocument.ocr_data.error}</p>
                                </div>
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="text-center py-4">
                          <AlertTriangle className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                          <p className="text-gray-500">No OCR data available</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Document Viewer - Inline */}
                {documentViewer.isOpen && (
                  <DocumentViewer
                    isOpen={documentViewer.isOpen}
                    onClose={handleCloseDocumentViewer}
                    documentId={documentViewer.documentId}
                    filename={documentViewer.filename}
                    token={token}
                  />
                )}

                {/* Verification Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <TrendingUp className="h-5 w-5" />
                      <span>Verification Decision</span>
                    </CardTitle>
                    <CardDescription>
                      Review the document and make your verification decision
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="matchScoreThreshold" className="text-sm font-medium text-gray-600 dark:text-gray-300">
                          Match Score Threshold (%)
                        </Label>
                        <Input
                          id="matchScoreThreshold"
                          type="number"
                          min="0"
                          max="100"
                          value={matchScoreThreshold || ''}
                          onChange={(e) => {
                            const value = e.target.value;
                            const numValue = parseInt(value);
                            setMatchScoreThreshold(isNaN(numValue) ? 70 : numValue);
                          }}
                          className="mt-1"
                        />
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          Documents below this threshold will be auto-rejected
                        </p>
                      </div>
                    </div>
                    
                    <div>
                      <Label htmlFor="verificationNotes" className="text-sm font-medium text-gray-600 dark:text-gray-300">
                        Verification Notes
                      </Label>
                      <Textarea
                        id="verificationNotes"
                        placeholder="Add notes about your verification decision..."
                        value={verificationNotes}
                        onChange={(e) => setVerificationNotes(e.target.value)}
                        className="mt-1"
                        rows={3}
                      />
                    </div>

                    {/* Rejection Reasons - Only show when rejecting */}
                    <div className="border-t border-gray-200 pt-4">
                      <RejectionReasons
                        onReasonSelect={setSelectedRejectionReasons}
                        selectedReasons={selectedRejectionReasons}
                        customNotes={customRejectionNotes}
                        onCustomNotesChange={setCustomRejectionNotes}
                      />
                    </div>

                    <div className="flex space-x-4">
                      <Button
                        onClick={() => showConfirmation('approve')}
                        disabled={verifying}
                        className="flex-1 bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Approve Document
                      </Button>
                      <Button
                        onClick={() => showConfirmation('reject')}
                        disabled={verifying}
                        variant="destructive"
                        className="flex-1"
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Reject Document
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Select a Document
                  </h3>
                  <p className="text-gray-600">
                    Choose a document from the list to begin verification
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmationModal.isOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex items-center space-x-3 mb-4">
              <div className={`p-2 rounded-full ${
                confirmationModal.action === 'approve' 
                  ? 'bg-green-100 dark:bg-green-900/30' 
                  : 'bg-red-100 dark:bg-red-900/30'
              }`}>
                {confirmationModal.action === 'approve' ? (
                  <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-400" />
                ) : (
                  <XCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
                )}
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {confirmationModal.title}
              </h3>
            </div>
            
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              {confirmationModal.message}
            </p>
            
            <div className="flex space-x-3">
              <Button
                onClick={closeConfirmation}
                variant="outline"
                className="flex-1"
                disabled={verifying}
              >
                Cancel
              </Button>
              <Button
                onClick={() => handleVerification(confirmationModal.action)}
                disabled={verifying}
                className={`flex-1 ${
                  confirmationModal.action === 'approve'
                    ? 'bg-green-600 hover:bg-green-700'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {verifying ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Processing...
                  </div>
                ) : (
                  <>
                    {confirmationModal.action === 'approve' ? (
                      <CheckCircle className="h-4 w-4 mr-2" />
                    ) : (
                      <XCircle className="h-4 w-4 mr-2" />
                    )}
                    {confirmationModal.action === 'approve' ? 'Approve' : 'Reject'}
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentVerification; 