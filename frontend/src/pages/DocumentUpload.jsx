import React, { useState, useEffect, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { 
  Upload, 
  FileText, 
  CheckCircle, 
  AlertCircle,
  Trash2,
  Eye,
  XCircle,
  Download,
  AlertTriangle,
  Clock,
  X,
  Key,
  ChevronDown
} from 'lucide-react';
import { useToast } from '../hooks/useToast';
import { useAuthStore } from '../stores/authStore';
import { useKYCStatus } from '../hooks/useKYCStatus';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import GeminiVerificationResult from '../components/GeminiVerificationResult';

const DocumentUpload = () => {
  const { toast } = useToast();
  const { token, hasTemporaryPassword } = useAuthStore();
  const navigate = useNavigate();
  const { kycStatus, canUploadDocuments, loading: kycLoading } = useKYCStatus();

  // Check if user should see temporary password alert (new SSO users)
  const [showTempPasswordAlert, setShowTempPasswordAlert] = useState(() => {
    return hasTemporaryPassword();
  });

  // Timer for reappearing alert after "Remind Me Later"
  const [remindLaterTimer, setRemindLaterTimer] = useState(null);

  // Handle "Remind Me Later" click
  const handleRemindLater = () => {
    setShowTempPasswordAlert(false);
    
    // Clear any existing timer before setting a new one
    if (remindLaterTimer) {
      clearTimeout(remindLaterTimer);
    }
    
    // Set timer to show alert again after 5 minutes
    const timer = setTimeout(() => {
      if (hasTemporaryPassword()) {
        setShowTempPasswordAlert(true);
      }
    }, 5 * 60 * 1000); // 5 minutes in milliseconds
    
    setRemindLaterTimer(timer);
  };

  // Handle "Change Password Now" click
  const handleChangePassword = () => {
    // Clear any existing timer
    if (remindLaterTimer) {
      clearTimeout(remindLaterTimer);
      setRemindLaterTimer(null);
    }
    navigate('/profile');
  };

  // Cleanup timer on component unmount and when timer changes
  useEffect(() => {
    return () => {
      if (remindLaterTimer) {
        clearTimeout(remindLaterTimer);
      }
    };
  }, [remindLaterTimer]);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [existingDocuments, setExistingDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingExisting, setLoadingExisting] = useState(true);
  const [documentViewer, setDocumentViewer] = useState({
    isOpen: false,
    documentId: null,
    filename: null,
    documentUrl: null,
    loading: false
  });

  const [verificationResults, setVerificationResults] = useState({});

  // Fetch existing documents
  const fetchExistingDocuments = useCallback(async () => {
    if (!token) return;

    try {
      setLoadingExisting(true);
      const response = await axios.get('/api/documents/my-documents', {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Fix: Access documents from the correct path in the response
      const documents = response.data.data?.documents || response.data.data || [];
      setExistingDocuments(documents);
    } catch (error) {
      console.error('Failed to fetch existing documents:', error);
      toast({
        title: "Error",
        description: "Failed to load existing documents.",
        variant: "destructive"
      });
    } finally {
      setLoadingExisting(false);
    }
  }, [token, toast]);

  useEffect(() => {
    fetchExistingDocuments();
  }, [fetchExistingDocuments]);

  const onDrop = useCallback((acceptedFiles, rejectedFiles) => {
    // Handle rejected files
    if (rejectedFiles.length > 0) {
      rejectedFiles.forEach(({ file, errors }) => {
        errors.forEach(error => {
          toast({
            title: "File rejected",
            description: `${file.name}: ${error.message}`,
            variant: "destructive"
          });
        });
      });
    }

    // Add accepted files to state
    const newFiles = acceptedFiles.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      status: 'pending', // pending, uploading, success, error
      progress: 0,
      uploadedAt: null,
      documentType: 'pan' // Default to 'pan'
    }));

    setUploadedFiles(prev => [...prev, ...newFiles]);
  }, [toast]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/jpeg': ['.jpeg', '.jpg'],
      'image/png': ['.png'],
      'application/pdf': ['.pdf']
    },
    maxSize: 10 * 1024 * 1024, // 10MB
    multiple: true
  });

  const handleUpload = async (fileId) => {
    const fileData = uploadedFiles.find(f => f.id === fileId);
    if (!fileData) return;

    setUploadedFiles(prev => 
      prev.map(f => 
        f.id === fileId 
          ? { ...f, status: 'uploading', progress: 0 }
          : f
      )
    );

    const formData = new FormData();
    formData.append('document', fileData.file);
    formData.append('document_type', fileData.documentType);

    try {
      const response = await axios.post('/api/documents/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${token}`
        },
        onUploadProgress: (progressEvent) => {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadedFiles(prev => 
            prev.map(f => 
              f.id === fileId 
                ? { ...f, progress }
                : f
            )
          );
        }
      });

      if (response.data.success) {
        const documentId = response.data.data.document.id;
        
        setUploadedFiles(prev => 
          prev.map(f => 
            f.id === fileId 
              ? { 
                  ...f, 
                  status: 'success', 
                  progress: 100, 
                  uploadedAt: new Date(),
                  documentId: documentId
                }
              : f
          )
        );

        // Store verification results
        if (response.data.data.verification) {
          setVerificationResults(prev => ({
            ...prev,
            [documentId]: {
              verification: response.data.data.verification,
              customerData: response.data.data.customer_data,
              geminiAnalysis: response.data.data.gemini_analysis
            }
          }));
        }
        
        toast({
          title: "Upload successful",
          description: `${fileData.file.name} uploaded successfully`,
        });
        
        // Refresh existing documents
        fetchExistingDocuments();
      }
    } catch (error) {
      console.error('Upload error:', error);
      setUploadedFiles(prev => 
        prev.map(f => 
          f.id === fileId 
            ? { ...f, status: 'error', progress: 0 }
            : f
        )
      );
      
      toast({
        title: "Upload failed",
        description: error.response?.data?.error?.message || "Failed to upload document",
        variant: "destructive"
      });
    }
  };

  const handleUploadAll = async () => {
    const pendingFiles = uploadedFiles.filter(f => f.status === 'pending');
    for (const fileData of pendingFiles) {
      await handleUpload(fileData.id);
    }
  };

  const removeFile = (fileId) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== fileId));
  };

  const deleteExistingDocument = async (documentId) => {
    try {
      await axios.delete(`/api/documents/${documentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast({
        title: "Document deleted",
        description: "Document has been deleted successfully",
      });
      
      // Refresh existing documents
      fetchExistingDocuments();
    } catch (error) {
      console.error('Failed to delete document:', error);
      toast({
        title: "Delete failed",
        description: "Failed to delete document",
        variant: "destructive"
      });
    }
  };

  const handleViewDocument = async (documentId, filename) => {
    try {
      setDocumentViewer({
        isOpen: true,
        documentId,
        filename,
        documentUrl: null,
        loading: true
      });

      const response = await axios.get(`/api/documents/${documentId}/view`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });
      
      const blob = new Blob([response.data], { type: response.headers['content-type'] });
      const url = window.URL.createObjectURL(blob);
      
      setDocumentViewer({
        isOpen: true,
        documentId,
        filename,
        documentUrl: url,
        loading: false
      });
    } catch (error) {
      console.error('Failed to view document:', error);
      toast({
        title: "View failed",
        description: "Failed to open document for viewing",
        variant: "destructive"
      });
      setDocumentViewer({
        isOpen: false,
        documentId: null,
        filename: null,
        documentUrl: null,
        loading: false
      });
    }
  };

  const handleCloseDocumentViewer = () => {
    if (documentViewer.documentUrl) {
      window.URL.revokeObjectURL(documentViewer.documentUrl);
    }
    setDocumentViewer({
      isOpen: false,
      documentId: null,
      filename: null,
      documentUrl: null,
      loading: false
    });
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
      
      toast({
        title: "Download successful",
        description: `${filename} downloaded successfully`,
      });
    } catch (error) {
      console.error('Failed to download document:', error);
      toast({
        title: "Download failed",
        description: "Failed to download document",
        variant: "destructive"
      });
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'uploading':
        return <Upload className="h-4 w-4 text-blue-500 animate-spin" />;
      default:
        return <FileText className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'success':
        return 'bg-green-100 text-green-800';
      case 'error':
        return 'bg-red-100 text-red-800';
      case 'uploading':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getVerificationStatusColor = (status) => {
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

  const getVerificationStatusIcon = (status) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'rejected':
        return <XCircle className="h-4 w-4 text-red-600" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-600" />;
      default:
        return <FileText className="h-4 w-4 text-gray-600" />;
    }
  };

  const pendingCount = uploadedFiles.filter(f => f.status === 'pending').length;
  const errorCount = uploadedFiles.filter(f => f.status === 'error').length;
  const failedDocumentsCount = existingDocuments.filter(doc => doc.status === 'rejected').length;
  const approvedDocumentsCount = existingDocuments.filter(doc => doc.status === 'approved').length;
  const pendingDocumentsCount = existingDocuments.filter(doc => doc.status === 'pending').length;

  // Show loading state while checking KYC status
  if (kycLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto text-center">
          <Card>
            <CardContent className="p-8">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-300">Checking KYC status...</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Check if user can upload documents
  if (!canUploadDocuments) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto text-center">
          <Card>
            <CardContent className="p-8">
              <AlertTriangle className="h-16 w-16 text-yellow-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                KYC Application Required
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                {kycStatus?.status === 'draft' 
                  ? "Please submit your KYC application first before uploading documents."
                  : "Please complete your KYC application first before uploading documents."
                }
              </p>
              <div className="text-xs text-gray-500 mb-4">
                Debug: Status: {kycStatus?.status}, HasApplication: {kycStatus?.hasApplication?.toString()}
              </div>
              <Button 
                onClick={() => navigate('/kyc-application')}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {kycStatus?.status === 'draft' ? 'Submit KYC Application' : 'Complete KYC Application'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Document Upload</h1>
        <p className="text-gray-600 dark:text-gray-300">
          Upload your identity documents for KYC verification. You have uploaded {existingDocuments.length} document{existingDocuments.length !== 1 ? 's' : ''} so far.
        </p>
      </div>

      {/* Temporary Password Alert */}
      {showTempPasswordAlert && (
        <div className="mb-6">
          <Card className="border-orange-200 dark:border-orange-700 bg-orange-50 dark:bg-orange-900/20">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0">
                    <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-full">
                      <Key className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-orange-900 dark:text-orange-100 mb-2">
                      🔐 Security Action Required
                    </h3>
                                          <p className="text-orange-800 dark:text-orange-200 mb-4">
                        Welcome to VeriTrust Bank! For your security, please change your temporary password immediately. 
                        Check your email for the temporary password if you haven't received it yet.
                      </p>
                    <div className="flex items-center space-x-4">
                      <Button
                        onClick={handleChangePassword}
                        className="bg-orange-600 hover:bg-orange-700 text-white"
                      >
                        Change Password Now
                      </Button>
                      <Button
                        variant="outline"
                        onClick={handleRemindLater}
                        className="text-orange-700 dark:text-orange-300 border-orange-300 dark:border-orange-600 hover:bg-orange-50 dark:hover:bg-orange-900/30"
                      >
                        Remind Me Later
                      </Button>
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowTempPasswordAlert(false);
                    // Clear any existing timer when manually dismissed
                    if (remindLaterTimer) {
                      clearTimeout(remindLaterTimer);
                      setRemindLaterTimer(null);
                    }
                  }}
                  className="text-orange-600 dark:text-orange-400 hover:text-orange-800 dark:hover:text-orange-200"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="flex gap-6">
        {/* Left Column - Main Content */}
        <div className="flex-1 border-r border-gray-200 dark:border-gray-700 pr-6">
          {/* Stats Cards */}
          {!loadingExisting && (
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Total</span>
                    <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400">{existingDocuments.length + uploadedFiles.length}</Badge>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Approved</span>
                    <Badge className="bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400">{approvedDocumentsCount}</Badge>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Pending</span>
                    <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400">{pendingDocumentsCount + pendingCount}</Badge>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Failed</span>
                    <Badge className="bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400">{failedDocumentsCount}</Badge>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-300">To Upload</span>
                    <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400">{uploadedFiles.length}</Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Upload Area */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Upload Documents</CardTitle>
              <CardDescription>
                Drag and drop your identity documents here or click to browse
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                  isDragActive
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
                }`}
              >
                <input {...getInputProps()} />
                <Upload className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
                {isDragActive ? (
                  <p className="text-blue-600 dark:text-blue-400">Drop the files here...</p>
                ) : (
                  <div>
                    <p className="text-gray-600 dark:text-gray-300 mb-2">
                      Drag & drop files here, or click to select files
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Supports: JPG, PNG, PDF (Max 10MB each)
                    </p>
                    <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                      📋 Select document type after uploading (PAN, Aadhaar, Passport, Driving License)
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Pending Uploads */}
          {uploadedFiles.length > 0 && (
            <Card className="mb-6">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Pending Uploads</CardTitle>
                  {pendingCount > 0 && (
                    <Button onClick={handleUploadAll} disabled={loading}>
                      Upload All
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {uploadedFiles.map((fileData) => (
                    <div
                      key={fileData.id}
                      className="flex items-center justify-between p-4 border rounded-lg"
                    >
                      <div className="flex items-center space-x-4">
                        <div className="p-2 bg-gray-100 rounded-full">
                          <FileText className="h-5 w-5 text-gray-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{fileData.file.name}</p>
                          <p className="text-sm text-gray-500">
                            {(fileData.file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                          {fileData.status !== 'pending' && (
                            <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                              {fileData.documentType === 'pan' && 'PAN Card'}
                              {fileData.documentType === 'aadhar' && 'Aadhaar Card'}
                              {fileData.documentType === 'passport' && 'Passport'}
                              {fileData.documentType === 'driving_license' && 'Driving License'}
                            </p>
                          )}
                          {fileData.status === 'pending' && (
                            <div className="mt-2">
                              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Document Type:
                              </label>
                              <select
                                value={fileData.documentType}
                                onChange={(e) => {
                                  setUploadedFiles(prev => 
                                    prev.map(f => 
                                      f.id === fileData.id 
                                        ? { ...f, documentType: e.target.value }
                                        : f
                                    )
                                  );
                                }}
                                className="block w-full px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                              >
                                <option value="pan">PAN Card</option>
                                <option value="aadhar">Aadhaar Card</option>
                                <option value="passport">Passport</option>
                                <option value="driving_license">Driving License</option>
                              </select>
                            </div>
                          )}
                          {fileData.status === 'uploading' && (
                            <div className="mt-2">
                              <div className="w-full bg-gray-200 rounded-full h-2">
                                <div
                                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                                  style={{ width: `${fileData.progress}%` }}
                                ></div>
                              </div>
                              <p className="text-xs text-gray-500 mt-1">{fileData.progress}%</p>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {fileData.status === 'pending' && (
                          <Button
                            size="sm"
                            onClick={() => handleUpload(fileData.id)}
                            className="flex items-center space-x-2"
                          >
                            <Upload className="h-4 w-4" />
                            <span>Upload</span>
                          </Button>
                        )}

                        {fileData.status === 'success' && (
                          <div className="flex items-center space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleViewDocument(fileData.documentId, fileData.file.name)}
                              className="flex items-center space-x-2"
                            >
                              <Eye className="h-4 w-4" />
                              <span>View</span>
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDownloadDocument(fileData.documentId, fileData.file.name)}
                              className="flex items-center space-x-2"
                            >
                              <Download className="h-4 w-4" />
                              <span>Download</span>
                            </Button>
                          </div>
                        )}

                        {fileData.status === 'error' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleUpload(fileData.id)}
                            className="flex items-center space-x-2 text-red-600 hover:text-red-700"
                          >
                            <Upload className="h-4 w-4" />
                            <span>Retry</span>
                          </Button>
                        )}

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => removeFile(fileData.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      {/* Gemini Verification Results for Newly Uploaded Files */}
                      {fileData.status === 'success' && fileData.documentId && verificationResults[fileData.documentId] && (
                        <div className="mt-4 border-t border-gray-200 pt-4">
                          <GeminiVerificationResult
                            verification={verificationResults[fileData.documentId].verification}
                            customerData={verificationResults[fileData.documentId].customerData}
                            geminiAnalysis={verificationResults[fileData.documentId].geminiAnalysis}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Existing Documents */}
          {loadingExisting && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Previously Uploaded Documents</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400 mx-auto"></div>
                  <p className="mt-2 text-gray-600 dark:text-gray-300">Loading your documents...</p>
                </div>
              </CardContent>
            </Card>
          )}

          {!loadingExisting && existingDocuments.length === 0 && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Previously Uploaded Documents</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No documents uploaded yet</p>
                  <p className="text-sm text-gray-500 mt-1">Upload your first document above</p>
                </div>
              </CardContent>
            </Card>
          )}

          {!loadingExisting && existingDocuments.length > 0 && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Previously Uploaded Documents</CardTitle>
                <CardDescription>
                  Your documents that have been uploaded and processed
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {existingDocuments.map((doc) => (
                                         <div
                       key={doc.id}
                       className={`border rounded-lg bg-gray-50 overflow-hidden cursor-pointer transition-all hover:shadow-md hover:border-blue-300 ${
                         documentViewer.documentId === doc.id ? 'ring-2 ring-blue-500 bg-blue-50 border-blue-300' : ''
                       }`}
                       onClick={() => handleViewDocument(doc.id, doc.original_filename)}
                     >
                      {/* Document Header */}
                      <div className="flex items-center justify-between p-4">
                                                                          <div className="flex items-center space-x-4">
                           <div className="p-2 bg-blue-100 rounded-full">
                             <FileText className="h-5 w-5 text-blue-600" />
                           </div>
                           <div>
                            <p className="font-medium text-gray-900">
                              {doc.original_filename}
                            </p>
                            <div className="flex items-center space-x-4 text-sm text-gray-500">
                              <span className="capitalize">{doc.document_type}</span>
                              <span>•</span>
                              <span>{new Date(doc.created_at).toLocaleDateString()}</span>
                              <span>•</span>
                                                          <Badge className={getVerificationStatusColor(doc.status)}>
                              {doc.status || 'pending'}
                            </Badge>
                              {doc.match_score && (
                                <>
                                  <span>•</span>
                                  <span>Match Score: {doc.match_score}%</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewDocument(doc.id, doc.original_filename);
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDownloadDocument(doc.id, doc.original_filename);
                            }}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteExistingDocument(doc.id);
                            }}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                                          {/* Rejection Remarks Section */}
                    {doc.status === 'rejected' && doc.verification_notes && (
                        <div className="border-t border-gray-200 bg-red-50 p-4">
                          <div className="flex items-start space-x-3">
                            <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                            <div className="flex-1">
                              <h4 className="font-medium text-red-900 mb-1">Document Rejected</h4>
                              <p className="text-sm text-red-700 mb-2">{doc.verification_notes}</p>
                              <div className="flex items-center space-x-4 text-xs text-red-600">
                                {doc.match_score && (
                                  <span>Match Score: {doc.match_score}%</span>
                                )}
                                <span>•</span>
                                <span>Reviewed on {new Date(doc.updated_at).toLocaleDateString()}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                                          {/* Approval Section */}
                    {doc.status === 'approved' && (
                        <div className="border-t border-gray-200 bg-green-50 p-4">
                          <div className="flex items-start space-x-3">
                            <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                            <div className="flex-1">
                              <h4 className="font-medium text-green-900 mb-1">Document Approved</h4>
                              {doc.verification_notes && (
                                <p className="text-sm text-green-700 mb-2">{doc.verification_notes}</p>
                              )}
                              <div className="flex items-center space-x-4 text-xs text-green-600">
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

                                          {/* Pending Section */}
                    {(!doc.status || doc.status === 'pending') && (
                        <div className="border-t border-gray-200 bg-yellow-50 p-4">
                          <div className="flex items-start space-x-3">
                            <Clock className="h-5 w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                            <div className="flex-1">
                              <h4 className="font-medium text-yellow-900 mb-1">Document Pending Review</h4>
                              <p className="text-sm text-yellow-700 mb-2">
                                Your document is being reviewed by our verification team. This usually takes 1-2 business days.
                              </p>
                              <div className="flex items-center space-x-4 text-xs text-yellow-600">
                                <span>Uploaded on {new Date(doc.created_at).toLocaleDateString()}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Gemini Verification Results */}
                      {verificationResults[doc.id] && (
                        <div className="border-t border-gray-200 p-4">
                          <GeminiVerificationResult
                            verification={verificationResults[doc.id].verification}
                            customerData={verificationResults[doc.id].customerData}
                            geminiAnalysis={verificationResults[doc.id].geminiAnalysis}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Instructions */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <AlertCircle className="h-5 w-5 text-blue-600" />
                <span>Document Requirements</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Supported Documents:</h4>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• PAN Card (Permanent Account Number)</li>
                    <li>• Passport</li>
                    <li>• Aadhar Card</li>
                    <li>• Driving License</li>
                    <li>• Voter ID Card</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Requirements:</h4>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• Clear, readable images</li>
                    <li>• Maximum file size: 10MB</li>
                    <li>• Supported formats: JPG, PNG, PDF</li>
                    <li>• All text should be visible</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Document Viewer */}
        <div className="w-1/2">
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Document Viewer</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">View and manage your documents</p>
          </div>
          {documentViewer.isOpen ? (
            <div className="bg-white dark:bg-gray-900 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 sticky top-4 h-fit">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center space-x-3">
                <FileText className="h-6 w-6 text-blue-600" />
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {documentViewer.filename}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Document Viewer
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDownloadDocument(documentViewer.documentId, documentViewer.filename)}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCloseDocumentViewer}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Content */}
            <div className="h-[calc(100vh-200px)] overflow-hidden p-4">
              {documentViewer.loading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600 dark:text-gray-300">Loading document...</p>
                  </div>
                </div>
              ) : documentViewer.documentUrl ? (
                <div className="h-full overflow-auto bg-gray-100 dark:bg-gray-800 rounded-lg">
                  {documentViewer.filename?.toLowerCase().match(/\.(jpg|jpeg|png|gif|bmp|webp)$/) ? (
                    <img
                      src={documentViewer.documentUrl}
                      alt={documentViewer.filename}
                      className="w-full h-auto max-h-full object-contain"
                    />
                  ) : documentViewer.filename?.toLowerCase().endsWith('.pdf') ? (
                    <iframe
                      src={`${documentViewer.documentUrl}#toolbar=0&navpanes=0&scrollbar=0`}
                      className="w-full h-full"
                      title={documentViewer.filename}
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center">
                        <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-600 dark:text-gray-300 mb-2">Document Preview Not Available</p>
                        <p className="text-sm text-gray-500">This file type cannot be previewed</p>
                        <Button
                          onClick={() => handleDownloadDocument(documentViewer.documentId, documentViewer.filename)}
                          variant="outline"
                          className="mt-4"
                        >
                          <Download className="h-4 w-4 mr-2" />
                          Download to View
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <AlertTriangle className="h-16 w-16 text-red-400 mx-auto mb-4" />
                    <p className="text-gray-600 dark:text-gray-300">Failed to load document</p>
                  </div>
                </div>
              )}
            </div>
          </div>
          ) : (
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600 p-8 text-center">
              <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Document Viewer</h3>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                Click on any document to view it here
              </p>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                <p>• View images, PDFs, and other documents</p>
                <p>• Download files directly from the viewer</p>
                <p>• Sticky positioning for easy browsing</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DocumentUpload; 