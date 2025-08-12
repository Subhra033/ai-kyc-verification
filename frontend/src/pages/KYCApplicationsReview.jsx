import React, { useState, useEffect, useCallback } from 'react';
import { useAuthStore } from '../stores/authStore';
import { useToast } from '../hooks/useToast';
import axios from 'axios';
import {
  Users,
  User,
  FileText,
  Search,
  Calendar,
  MapPin,
  Phone,
  Mail,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Download,
  X,
  RefreshCw,
  Heart,
  Award,
  Shield,
  Check,
  Ban,
  Building2
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';

const KYCApplicationsReview = () => {
  const { } = useAuthStore();
  const { toast } = useToast();
  
  const [applications, setApplications] = useState([]);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0
  });
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [showRejectionModal, setShowRejectionModal] = useState(false);
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [applicationDocuments, setApplicationDocuments] = useState([]);
  const [loadingDocuments, setLoadingDocuments] = useState(false);
  const [documentViewer, setDocumentViewer] = useState({
    isOpen: false,
    documentId: null,
    filename: '',
    documentUrl: null,
    loading: false
  });

  // Fetch KYC applications
  const fetchApplications = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/verifier/kyc-applications');
      setApplications(response.data.data.applications || []);
      setStats(response.data.data.stats || {
        total: 0,
        pending: 0,
        approved: 0,
        rejected: 0
      });
    } catch (error) {
      console.error('Failed to fetch applications:', error);
      toast({
        title: 'Error',
        description: 'Failed to load KYC applications',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  // Filter applications based on search term and status
  const filteredApplications = applications.filter(app => {
    const matchesSearch = app.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         app.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || app.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const handleReview = (action) => {
    console.log('handleReview called with action:', action);
    console.log('selectedApplication:', selectedApplication);
    
    if (!selectedApplication) {
      toast({
        title: 'Error',
        description: 'Please select an application first',
        variant: 'destructive'
      });
      return;
    }

    if (!selectedApplication.id) {
      toast({
        title: 'Error',
        description: 'Invalid application ID',
        variant: 'destructive'
      });
      return;
    }

    // Show confirmation modal first
    setPendingAction(action);
    setShowConfirmationModal(true);
  };

  const handleConfirmAction = async () => {
    const action = pendingAction;
    if (!action) return;

    try {
      console.log('Making API call to:', `/api/verifier/kyc-applications/${selectedApplication.id}/verify`);
      console.log('Request payload:', {
        action: action,
        notes: action === 'reject' ? 'Application rejected by verifier' : 'Application approved by verifier'
      });
      
      const response = await axios.post(`/api/verifier/kyc-applications/${selectedApplication.id}/verify`, {
        action: action,
        notes: action === 'reject' ? 'Application rejected by verifier' : 'Application approved by verifier'
      });
      
      console.log('API response:', response.data);

      toast({
        title: 'Success',
        description: `Application ${action} successfully`,
        variant: 'default'
      });

      // Show appropriate modal
      if (action === 'approve') {
        setShowWelcomeModal(true);
      } else if (action === 'reject') {
        setShowRejectionModal(true);
      }

      // Refresh applications
      await fetchApplications();
      setSelectedApplication(null);
      
      // Close confirmation modal
      setShowConfirmationModal(false);
      setPendingAction(null);
    } catch (error) {
      console.error('Review failed:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error status:', error.response?.status);
      toast({
        title: 'Error',
        description: error.response?.data?.message || `Failed to ${action} application. Please try again.`,
        variant: 'destructive'
      });
      
      // Close confirmation modal on error
      setShowConfirmationModal(false);
      setPendingAction(null);
    }
  };

  const handleCancelAction = () => {
    setShowConfirmationModal(false);
    setPendingAction(null);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400';
      case 'approved':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
      case 'rejected':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4" />;
      case 'approved':
        return <CheckCircle className="h-4 w-4" />;
      case 'rejected':
        return <XCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'Invalid Date';
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const handleApplicationSelect = (application) => {
    setSelectedApplication(application);
    setApplicationDocuments([]);
    setDocumentViewer({
      isOpen: false,
      documentId: null,
      filename: '',
      documentUrl: null,
      loading: false
    });
    
    // Fetch documents for the selected application
    if (application.document_ids) {
      fetchApplicationDocuments(application.document_ids);
    }
  };

  const fetchApplicationDocuments = async (documentIds) => {
    if (!documentIds || documentIds.length === 0) return;
    
    try {
      setLoadingDocuments(true);
      const documents = [];
      
      for (const docId of documentIds) {
        try {
          const response = await axios.get(`/api/documents/${docId}`);
          if (response.data.success) {
            documents.push(response.data.data.document);
          }
        } catch (error) {
          console.error(`Failed to fetch document ${docId}:`, error);
        }
      }
      
      setApplicationDocuments(documents);
    } catch (error) {
      console.error('Failed to fetch documents:', error);
      toast({
        title: 'Error',
        description: 'Failed to load documents',
        variant: 'destructive'
      });
    } finally {
      setLoadingDocuments(false);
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
        responseType: 'blob'
      });

      const blob = new Blob([response.data], { type: response.headers['content-type'] });
      const url = URL.createObjectURL(blob);

      setDocumentViewer(prev => ({
        ...prev,
        documentUrl: url,
        loading: false
      }));
    } catch (error) {
      console.error('Failed to view document:', error);
      setDocumentViewer(prev => ({
        ...prev,
        loading: false
      }));
      toast({
        title: 'Error',
        description: 'Failed to load document',
        variant: 'destructive'
      });
    }
  };

  const handleCloseDocumentViewer = () => {
    if (documentViewer.documentUrl) {
      URL.revokeObjectURL(documentViewer.documentUrl);
    }
    setDocumentViewer({
      isOpen: false,
      documentId: null,
      filename: '',
      documentUrl: null,
      loading: false
    });
  };

  const getDocumentStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400';
      case 'approved':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
      case 'rejected':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400';
    }
  };

  const handleDownloadDocument = async (documentId, filename) => {
    try {
      const response = await axios.get(`/api/documents/${documentId}/download`, {
        responseType: 'blob'
      });

      const blob = new Blob([response.data]);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: 'Success',
        description: 'Document downloaded successfully',
        variant: 'default'
      });
    } catch (error) {
      console.error('Download failed:', error);
      toast({
        title: 'Error',
        description: 'Failed to download document',
        variant: 'destructive'
      });
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return 'N/A';
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            KYC Applications Review
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Review and manage KYC applications from customers
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Total</span>
                <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400">{stats.total}</Badge>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Pending</span>
                <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400">{stats.pending}</Badge>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Approved</span>
                <Badge className="bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400">{stats.approved}</Badge>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Rejected</span>
                <Badge className="bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400">{stats.rejected}</Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Applications List */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Users className="h-5 w-5" />
                  <span>KYC Applications</span>
                  <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400">
                    {filteredApplications.length}
                  </Badge>
                </CardTitle>
                <CardDescription>
                  Select an application to review details and documents
                </CardDescription>
              </CardHeader>
              <CardContent>
                {/* Search and Filter */}
                <div className="space-y-4 mb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search applications..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant={filterStatus === 'all' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setFilterStatus('all')}
                    >
                      All
                    </Button>
                    <Button
                      variant={filterStatus === 'pending' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setFilterStatus('pending')}
                    >
                      Pending
                    </Button>
                    <Button
                      variant={filterStatus === 'approved' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setFilterStatus('approved')}
                    >
                      Approved
                    </Button>
                    <Button
                      variant={filterStatus === 'rejected' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setFilterStatus('rejected')}
                    >
                      Rejected
                    </Button>
                  </div>
                </div>

                {/* Applications List */}
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {loading ? (
                    <div className="text-center py-8">
                      <RefreshCw className="h-8 w-8 text-gray-400 dark:text-gray-500 mx-auto animate-spin mb-2" />
                      <p className="text-gray-500 dark:text-gray-400">Loading applications...</p>
                    </div>
                  ) : filteredApplications.length === 0 ? (
                    <div className="text-center py-8">
                      <Users className="h-8 w-8 text-gray-400 dark:text-gray-500 mx-auto mb-2" />
                      <p className="text-gray-500 dark:text-gray-400">No applications found</p>
                    </div>
                  ) : (
                    filteredApplications.map((app) => (
                      <div
                        key={app.id}
                        className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                          selectedApplication?.id === app.id
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                            : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                        }`}
                        onClick={() => handleApplicationSelect(app)}
                      >
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-full">
                            <User className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm text-gray-900 dark:text-white truncate">
                              {app.customer_name}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {app.email}
                            </p>
                          </div>
                          <Badge className={getStatusColor(app.status)}>
                            {getStatusIcon(app.status)}
                            <span className="ml-1">{app.status}</span>
                          </Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Application Details */}
          <div className="lg:col-span-1">
            {selectedApplication ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <User className="h-5 w-5" />
                    <span>Application Details</span>
                    <Badge className={getStatusColor(selectedApplication.status)}>
                      {getStatusIcon(selectedApplication.status)}
                      <span className="ml-1">{selectedApplication.status}</span>
                    </Badge>
                  </CardTitle>
                  <CardDescription>
                    Customer information and application details
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Customer Information */}
                  <div>
                    <h3 className="font-medium text-gray-900 dark:text-white mb-3">Personal Information</h3>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <User className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Full Name:</strong> {selectedApplication.personal_info?.fullName || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Calendar className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Date of Birth:</strong> {selectedApplication.personal_info?.dateOfBirth ? formatDate(selectedApplication.personal_info.dateOfBirth) : 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <User className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Gender:</strong> {selectedApplication.personal_info?.gender ? selectedApplication.personal_info.gender.charAt(0).toUpperCase() + selectedApplication.personal_info.gender.slice(1) : 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <MapPin className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Nationality:</strong> {selectedApplication.personal_info?.nationality ? selectedApplication.personal_info.nationality.charAt(0).toUpperCase() + selectedApplication.personal_info.nationality.slice(1) : 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <User className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Marital Status:</strong> {selectedApplication.personal_info?.maritalStatus ? selectedApplication.personal_info.maritalStatus.charAt(0).toUpperCase() + selectedApplication.personal_info.maritalStatus.slice(1) : 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Contact Information */}
                  <div>
                    <h3 className="font-medium text-gray-900 dark:text-white mb-3">Contact Information</h3>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <Mail className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Email:</strong> {selectedApplication.personal_info?.email || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Phone className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Phone:</strong> {selectedApplication.personal_info?.phone || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Phone className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Alternate Phone:</strong> {selectedApplication.personal_info?.alternatePhone || 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Address Information */}
                  <div>
                    <h3 className="font-medium text-gray-900 dark:text-white mb-3">Address Information</h3>
                    <div className="space-y-3">
                      <div className="flex items-start space-x-3">
                        <MapPin className="h-4 w-4 text-gray-400 mt-0.5" />
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Address Line 1:</strong> {selectedApplication.address_info?.addressLine1 || 'N/A'}
                        </div>
                      </div>
                      <div className="flex items-start space-x-3">
                        <MapPin className="h-4 w-4 text-gray-400 mt-0.5" />
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Address Line 2:</strong> {selectedApplication.address_info?.addressLine2 || 'N/A'}
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <MapPin className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>City:</strong> {selectedApplication.address_info?.city || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <MapPin className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>State:</strong> {selectedApplication.address_info?.state || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <MapPin className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Pincode:</strong> {selectedApplication.address_info?.pincode || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <MapPin className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Country:</strong> {selectedApplication.address_info?.country || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <MapPin className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Address Type:</strong> {selectedApplication.address_info?.addressType ? selectedApplication.address_info.addressType.charAt(0).toUpperCase() + selectedApplication.address_info.addressType.slice(1) : 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Employment Information */}
                  <div>
                    <h3 className="font-medium text-gray-900 dark:text-white mb-3">Employment Information</h3>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <Building2 className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Occupation:</strong> {selectedApplication.personal_info?.occupation || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Building2 className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Employer Name:</strong> {selectedApplication.personal_info?.employerName || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Building2 className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Annual Income:</strong> {selectedApplication.personal_info?.annualIncome || 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Additional Information */}
                  <div>
                    <h3 className="font-medium text-gray-900 dark:text-white mb-3">Additional Information</h3>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <FileText className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Source of Funds:</strong> {selectedApplication.personal_info?.sourceOfFunds ? selectedApplication.personal_info.sourceOfFunds.charAt(0).toUpperCase() + selectedApplication.personal_info.sourceOfFunds.slice(1) : 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <FileText className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Purpose of Account:</strong> {selectedApplication.personal_info?.purposeOfAccount ? selectedApplication.personal_info.purposeOfAccount.charAt(0).toUpperCase() + selectedApplication.personal_info.purposeOfAccount.slice(1) : 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Application Information */}
                  <div>
                    <h3 className="font-medium text-gray-900 dark:text-white mb-3">Application Information</h3>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <Calendar className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Submitted:</strong> {formatDate(selectedApplication.created_at)}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <FileText className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Documents:</strong> {selectedApplication.document_ids?.length || 0}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <User className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          <strong>Application ID:</strong> #{selectedApplication.id}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  {selectedApplication.status === 'pending' && (
                    <div className="flex space-x-3 pt-4">
                      <Button
                        onClick={() => handleReview('approve')}
                        className="flex-1 bg-green-600 hover:bg-green-700"
                      >
                        <Check className="h-4 w-4 mr-2" />
                        Approve
                      </Button>
                      <Button
                        onClick={() => handleReview('reject')}
                        variant="destructive"
                        className="flex-1"
                      >
                        <Ban className="h-4 w-4 mr-2" />
                        Reject
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <User className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                    No Application Selected
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400">
                    Select an application from the list to view details
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Documents Section - Below Applications and Details */}
        {selectedApplication && (
          <div className="mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-10 gap-6">
              {/* Document List - 30% */}
              <div className="lg:col-span-3">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <FileText className="h-5 w-5" />
                      <span>Uploaded Documents</span>
                      <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400">
                        {applicationDocuments.length}
                      </Badge>
                    </CardTitle>
                    <CardDescription>
                      Select a document to view it in the viewer
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {loadingDocuments ? (
                      <div className="text-center py-8">
                        <RefreshCw className="h-8 w-8 text-gray-400 dark:text-gray-500 mx-auto animate-spin mb-2" />
                        <p className="text-gray-500 dark:text-gray-400">Loading documents...</p>
                      </div>
                    ) : applicationDocuments.length === 0 ? (
                      <div className="text-center py-8">
                        <FileText className="h-8 w-8 text-gray-400 dark:text-gray-500 mx-auto mb-2" />
                        <p className="text-sm text-gray-500 dark:text-gray-400">No documents uploaded</p>
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[calc(100vh-400px)] overflow-y-auto">
                        {applicationDocuments.map((doc) => (
                          <div
                            key={doc.id}
                            className={`p-2 rounded-lg border cursor-pointer transition-colors ${
                              documentViewer.documentId === doc.id
                                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                                : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                            }`}
                            onClick={() => handleViewDocument(doc.id, doc.filename)}
                          >
                            <div className="flex items-center space-x-3">
                              <div className="p-1 bg-blue-100 dark:bg-blue-900/20 rounded">
                                <FileText className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-xs text-gray-900 dark:text-white truncate">
                                  {doc.filename}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                  {doc.document_type} • {formatFileSize(doc.file_size)}
                                </p>
                                <p className="text-xs text-gray-400 dark:text-gray-500">
                                  {formatDate(doc.created_at)}
                                </p>
                              </div>
                              <Badge className={`text-xs ${getDocumentStatusColor(doc.status)}`}>
                                {doc.status}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Document Viewer - 70% */}
              <div className="lg:col-span-7">
                {documentViewer.isOpen ? (
                  <Card>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                          <div>
                            <CardTitle className="text-base">
                              {documentViewer.filename}
                            </CardTitle>
                            <CardDescription>
                              Document Viewer
                            </CardDescription>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDownloadDocument(documentViewer.documentId, documentViewer.filename)}
                          >
                            <Download className="h-4 w-4" />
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
                    </CardHeader>
                    <CardContent className="p-0">
                      <div className="h-[calc(100vh-400px)] overflow-hidden">
                        {documentViewer.loading ? (
                          <div className="flex items-center justify-center h-full">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                            <span className="ml-2 text-gray-600 dark:text-gray-400">Loading...</span>
                          </div>
                        ) : documentViewer.documentUrl ? (
                          <iframe
                            src={documentViewer.documentUrl}
                            className="w-full h-full border-0"
                            title={documentViewer.filename}
                          />
                        ) : (
                          <div className="flex items-center justify-center h-full">
                            <p className="text-gray-500 dark:text-gray-400">Failed to load document</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <Card>
                    <CardContent className="text-center py-12">
                      <FileText className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                        Document Viewer
                      </h3>
                      <p className="text-gray-500 dark:text-gray-400">
                        Select a document from the list to view it here
                      </p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Confirmation Modal */}
        {showConfirmationModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-8 max-w-md mx-4">
              <div className="text-center">
                <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-blue-100 mb-4">
                  <Shield className="h-8 w-8 text-blue-600" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Confirm Action
                </h3>
                <p className="text-sm text-gray-600 mb-6">
                  Are you sure you want to <strong>{pendingAction}</strong> this KYC application?
                  <br />
                  <span className="text-xs text-gray-500">
                    Application: {selectedApplication?.customer_name} ({selectedApplication?.email})
                  </span>
                </p>
                <div className="space-y-3">
                  <Button
                    onClick={handleConfirmAction}
                    className={`w-full ${
                      pendingAction === 'approve' 
                        ? 'bg-green-600 hover:bg-green-700' 
                        : 'bg-red-600 hover:bg-red-700'
                    }`}
                  >
                    {pendingAction === 'approve' ? (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Yes, Approve Application
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4 mr-2" />
                        Yes, Reject Application
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleCancelAction}
                    className="w-full"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Welcome Modal */}
        {showWelcomeModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-8 max-w-md mx-4">
              <div className="text-center">
                <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-4">
                  <Heart className="h-8 w-8 text-green-600" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Welcome to VeriTrust Bank! 🎉
                </h3>
                <p className="text-sm text-gray-600 mb-6">
                  Congratulations! Your KYC application has been approved. You are now a valued customer of VeriTrust Bank.
                </p>
                <div className="space-y-3">
                  <Button
                    onClick={() => window.open('https://internet-banking.veritrustbank.com', '_blank')}
                    className="w-full bg-blue-600 hover:bg-blue-700"
                  >
                    <Award className="h-4 w-4 mr-2" />
                    Access Internet Banking
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setShowWelcomeModal(false)}
                    className="w-full"
                  >
                    Close
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Rejection Modal */}
        {showRejectionModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-8 max-w-md mx-4">
              <div className="text-center">
                <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-100 mb-4">
                  <AlertTriangle className="h-8 w-8 text-red-600" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  KYC Application Status
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  Your KYC application requires additional information. Don't worry, this is common and easily resolved!
                </p>
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                  <p className="text-sm text-yellow-800">
                    <strong>Next Steps:</strong> Please review the feedback provided and submit the required documents. 
                    Our team is here to help you complete the process successfully.
                  </p>
                </div>
                <Button
                  onClick={() => setShowRejectionModal(false)}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  <Shield className="h-4 w-4 mr-2" />
                  I Understand
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default KYCApplicationsReview; 