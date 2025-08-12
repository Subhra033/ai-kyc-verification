import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { 
  Upload, 
  FileText, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  ArrowRight,
  Building2,
  Shield,
  TrendingUp,
  Users,
  RefreshCw,
  Key,
  X,
  Lock
} from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { useKYCStatus } from '../hooks/useKYCStatus';
import useCustomerDashboard from '../hooks/useCustomerDashboard';
import ComplianceLogos from '../components/ComplianceLogos';

const CustomerDashboard = () => {
  const navigate = useNavigate();
  const { user, hasTemporaryPassword } = useAuthStore();
  const { kycStatus, canUploadDocuments } = useKYCStatus();
  const { stats, recentDocuments, loading, error, refetch } = useCustomerDashboard();
  
  // Check if user should see temporary password alert (new SSO users)
  const [showTempPasswordAlert, setShowTempPasswordAlert] = React.useState(() => {
    return hasTemporaryPassword();
  });

  // Timer for reappearing alert after "Remind Me Later"
  const [remindLaterTimer, setRemindLaterTimer] = React.useState(null);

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
  React.useEffect(() => {
    return () => {
      if (remindLaterTimer) {
        clearTimeout(remindLaterTimer);
      }
    };
  }, [remindLaterTimer]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800/30';
      case 'rejected':
        return 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800/30';
      case 'draft':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800/30';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800/30';
      case 'not_started':
        return 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-900/20 dark:text-gray-400 dark:border-gray-800/30';
      default:
        return 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800/30';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="h-4 w-4" />;
      case 'rejected':
        return <AlertCircle className="h-4 w-4" />;
      case 'pending':
        return <Clock className="h-4 w-4" />;
      case 'not_started':
        return <FileText className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  const quickActions = [
    // Special "Get Started" action for first-time users
    ...(hasTemporaryPassword() ? [{
      title: 'Get Started',
      description: 'Begin your KYC verification journey',
      icon: ArrowRight,
      action: () => navigate('/kyc-application'),
      color: 'bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700',
      disabled: false
    }] : []),
    // Only show these actions for returning users (not first-time users)
    ...(!hasTemporaryPassword() ? [
      ...(kycStatus?.hasApplication && kycStatus?.status !== 'approved' ? [{
        title: 'Upload Documents',
        description: 'Upload your KYC documents for verification',
        icon: Upload,
        action: () => navigate('/upload'),
        color: 'bg-blue-500 hover:bg-blue-600',
        disabled: !canUploadDocuments
      }] : []),
      ...(kycStatus?.status !== 'approved' ? [{
        title: 'KYC Application',
        description: 'Complete your KYC application form',
        icon: FileText,
        action: () => navigate('/kyc-application'),
        color: 'bg-green-500 hover:bg-green-600'
      }] : []),
      ...(kycStatus?.status !== 'approved' ? [{
        title: 'Document Status',
        description: 'Check the status of your uploaded documents',
        icon: Shield,
        action: () => navigate('/document-status'),
        color: 'bg-purple-500 hover:bg-purple-600'
      }] : [])
    ] : []),
    {
      title: 'View Profile',
      description: 'Manage your account settings',
      icon: Users,
      action: () => navigate('/profile'),
      color: 'bg-purple-500 hover:bg-purple-600'
    },
    ...(kycStatus?.status === 'approved' ? [{
      title: 'Banking Services',
      description: 'Access your banking dashboard',
      icon: Building2,
      action: () => navigate('/profile'),
      color: 'bg-green-500 hover:bg-green-600'
    }] : [])
  ];

  return (
    <>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-200 relative overflow-hidden">
        {/* Background Image */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-40 dark:opacity-35"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1563013544-824ae1b704d3?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80')`,
            transform: 'scale(1.1)'
          }}
        />
        
        {/* Content Container */}
        <div className="relative z-10 max-w-7xl mx-auto p-8">
        {/* Welcome Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                {hasTemporaryPassword() ? 'Welcome to VeriTrust Bank!' : `Welcome back, ${user?.full_name || 'User'}!`}
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                {hasTemporaryPassword() 
                  ? 'We\'re excited to have you on board! Let\'s get started with your KYC verification process.'
                  : 'Complete your KYC verification process to unlock all banking services'
                }
              </p>
              {error && (
                <p className="text-red-600 dark:text-red-400 text-sm mt-2">
                  {error} - <button onClick={refetch} className="underline">Try again</button>
                </p>
              )}
            </div>
            <div className="flex items-center space-x-4">
              <Button
                variant="outline"
                size="sm"
                onClick={refetch}
                disabled={loading}
                className="flex items-center space-x-2"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </Button>
              <div className="flex items-center space-x-2">
                <Building2 className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                <span className="text-xl font-bold text-gray-900 dark:text-white">VeriTrust Bank</span>
              </div>
            </div>
          </div>
        </div>

        {/* First Time User Welcome Banner */}
        {hasTemporaryPassword() && (
          <div className="mb-6">
            <Card className="border-blue-200 dark:border-blue-700 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20">
              <CardContent className="p-6">
                <div className="flex items-center space-x-4">
                  <div className="flex-shrink-0">
                    <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-full">
                      <Building2 className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-1">
                      🎉 Welcome to VeriTrust Bank!
                    </h3>
                    <p className="text-blue-800 dark:text-blue-200">
                      We're thrilled to have you join our banking family. Your account has been successfully created and you're just a few steps away from accessing all our services.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}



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

        {/* Welcome Onboard Message for Approved KYC */}
        {kycStatus?.status === 'approved' && (
          <div className="mb-8">
            <Card className="border-green-200 dark:border-green-700 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20">
              <CardContent className="p-8">
                <div className="text-center">
                  <div className="mx-auto w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mb-6">
                    <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
                  </div>
                  <h2 className="text-3xl font-bold text-green-900 dark:text-green-100 mb-4">
                    🎉 Welcome to VeriTrust Bank!
                  </h2>
                  <p className="text-lg text-green-800 dark:text-green-200 mb-6 max-w-2xl mx-auto">
                    Congratulations! Your KYC verification has been completed successfully. 
                    Your account is now fully activated and you can access all our banking services.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4 justify-center">
                    <Button 
                      onClick={() => navigate('/profile')}
                      className="bg-green-600 hover:bg-green-700 text-white px-8 py-3"
                    >
                      <Building2 className="mr-2 h-5 w-5" />
                      Access Banking Services
                    </Button>
                    <Button 
                      variant="outline"
                      onClick={() => navigate('/profile')}
                      className="border-green-300 text-green-700 hover:bg-green-50 dark:border-green-600 dark:text-green-300 dark:hover:bg-green-900/30"
                    >
                      <Users className="mr-2 h-5 w-5" />
                      View Profile
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Stats Cards - Only show if KYC is not approved and not first-time user */}
        {kycStatus?.status !== 'approved' && !hasTemporaryPassword() && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="card-hover">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Documents Uploaded</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {loading ? '...' : stats.documentsUploaded}
                  </p>
                </div>
                <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-full">
                  <Upload className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Verified</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {loading ? '...' : stats.documentsVerified}
                  </p>
                </div>
                <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded-full">
                  <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Pending</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {loading ? '...' : stats.pendingDocuments}
                  </p>
                </div>
                <div className="p-3 bg-yellow-100 dark:bg-yellow-900/20 rounded-full">
                  <Clock className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">KYC Status</p>
                  <Badge className={getStatusColor(stats.kycStatus)}>
                    {loading ? '...' : (stats.kycStatus || 'Not Started')}
                  </Badge>
                </div>
                <div className="p-3 bg-purple-100 dark:bg-purple-900/20 rounded-full">
                  <Shield className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {quickActions.map((action, index) => (
            <Card 
              key={index} 
              className="card-hover cursor-pointer"
              onClick={action.disabled ? undefined : action.action}
            >
              <CardContent className="p-6">
                <div className="flex items-center space-x-4">
                  <div className={`p-3 rounded-full ${action.color} ${action.disabled ? 'opacity-50' : ''}`}>
                    <action.icon className="h-6 w-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 dark:text-white">{action.title}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{action.description}</p>
                  </div>
                  {!action.disabled && (
                    <ArrowRight className="h-4 w-4 text-gray-400" />
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>



        {/* Recent Documents and KYC Progress - Only show if KYC is not approved and not first-time user */}
        {kycStatus?.status !== 'approved' && !hasTemporaryPassword() && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Recent Documents */}
          <Card>
            <CardHeader>
              <CardTitle className="text-gray-900 dark:text-white">Recent Documents</CardTitle>
              <CardDescription className="text-gray-600 dark:text-gray-400">
                Your recently uploaded documents
              </CardDescription>
            </CardHeader>
            <CardContent>
              {recentDocuments.length > 0 ? (
                <div className="space-y-4">
                  {recentDocuments.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="p-2 bg-gray-100 dark:bg-gray-800 rounded">
                          <FileText className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{doc.name}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            Uploaded on {doc.uploadedAt}
                          </p>
                        </div>
                      </div>
                      <Badge className={getStatusColor(doc.status)}>
                        {getStatusIcon(doc.status)}
                        <span className="ml-1">{doc.status}</span>
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-300 mb-4">
                    {kycStatus?.hasApplication 
                      ? kycStatus?.status === 'draft'
                        ? "Submit your KYC application first to upload documents"
                        : "No documents uploaded yet"
                      : "Complete your KYC application first to upload documents"
                    }
                  </p>
                  <Button 
                    onClick={() => navigate('/upload')} 
                    disabled={!canUploadDocuments}
                    className={`${canUploadDocuments ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gray-400 cursor-not-allowed'}`}
                  >
                    Upload Documents
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* KYC Progress */}
          <Card>
            <CardHeader>
              <CardTitle className="text-gray-900 dark:text-white">KYC Progress</CardTitle>
              <CardDescription className="text-gray-600 dark:text-gray-400">
                Track your KYC verification progress
              </CardDescription>
            </CardHeader>
            <CardContent>
              {kycStatus ? (
                <>
                  {/* Overall Progress */}
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-900 dark:text-white">Overall Progress</span>
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        {(() => {
                          if (kycStatus.status === 'approved') return '100% completed';
                          if (kycStatus.status === 'rejected') return '100% completed';
                          if (kycStatus.status === 'draft') return '30% completed';
                          if (kycStatus.hasApplication && kycStatus.status === 'pending') return '60% completed';
                          if (kycStatus.hasApplication) return '30% completed';
                          return '0% completed';
                        })()}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                      <div 
                        className={`h-3 rounded-full transition-all duration-700 ${
                          kycStatus.status === 'approved'
                            ? 'bg-green-500 dark:bg-green-400'
                            : kycStatus.status === 'rejected'
                            ? 'bg-red-500 dark:bg-red-400'
                            : kycStatus.status === 'draft'
                            ? 'bg-yellow-500 dark:bg-yellow-400'
                            : kycStatus.hasApplication
                            ? 'bg-yellow-500 dark:bg-yellow-400'
                            : 'bg-red-500 dark:bg-red-400'
                        }`}
                        style={{ 
                          width: (() => {
                            if (kycStatus.status === 'approved') return '100%';
                            if (kycStatus.status === 'rejected') return '100%';
                            if (kycStatus.status === 'draft') return '30%';
                            if (kycStatus.hasApplication && kycStatus.status === 'pending') return '60%';
                            if (kycStatus.hasApplication) return '30%';
                            return '0%';
                          })()
                        }}
                      ></div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    {/* Application Submitted */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-900 dark:text-white">
                          {kycStatus.status === 'draft' ? 'Draft Saved' : 'Application Submitted'}
                        </span>
                        {kycStatus.hasApplication ? (
                          kycStatus.status === 'draft' ? (
                            <FileText className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                          ) : (
                            <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                          )
                        ) : (
                          <Clock className="h-5 w-5 text-red-600 dark:text-red-400" />
                        )}
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full transition-all duration-500 ${
                            kycStatus.hasApplication 
                              ? kycStatus.status === 'draft'
                                ? 'bg-yellow-500 dark:bg-yellow-400'
                                : 'bg-green-500 dark:bg-green-400' 
                              : 'bg-red-500 dark:bg-red-400'
                          }`}
                          style={{ width: kycStatus.hasApplication ? '100%' : '0%' }}
                        ></div>
                      </div>
                      {kycStatus.status === 'draft' && (
                        <p className="text-xs text-yellow-600 dark:text-yellow-400">
                          Your application draft has been saved. Complete and submit when ready.
                        </p>
                      )}
                    </div>

                    {/* Document Verification */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-900 dark:text-white">Document Verification</span>
                        {kycStatus.status === 'approved' || (stats.documentsVerified > 0 && kycStatus.hasApplication) ? (
                          <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                        ) : kycStatus.status === 'rejected' ? (
                          <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
                        ) : kycStatus.status === 'draft' ? (
                          <Clock className="h-5 w-5 text-red-600 dark:text-red-400" />
                        ) : (
                          <Clock className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                        )}
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full transition-all duration-500 ${
                            kycStatus.status === 'approved' || (stats.documentsVerified > 0 && kycStatus.hasApplication)
                              ? 'bg-green-500 dark:bg-green-400'
                              : kycStatus.status === 'rejected'
                              ? 'bg-red-500 dark:bg-red-400'
                              : kycStatus.status === 'draft'
                              ? 'bg-red-500 dark:bg-red-400'
                              : 'bg-yellow-500 dark:bg-yellow-400'
                          }`}
                          style={{ 
                            width: kycStatus.status === 'approved' || (stats.documentsVerified > 0 && kycStatus.hasApplication) 
                              ? '100%' 
                              : kycStatus.status === 'rejected'
                              ? '100%'
                              : kycStatus.status === 'draft'
                              ? '0%'
                              : kycStatus.hasApplication 
                              ? '50%' 
                              : '0%'
                          }}
                        ></div>
                      </div>
                      {kycStatus.status === 'draft' && (
                        <p className="text-xs text-red-600 dark:text-red-400">
                          Submit your application to start document verification.
                        </p>
                      )}
                    </div>

                    {/* Final Approval */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-900 dark:text-white">Final Approval</span>
                        {kycStatus.status === 'approved' ? (
                          <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                        ) : kycStatus.status === 'rejected' ? (
                          <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
                        ) : kycStatus.status === 'draft' ? (
                          <Clock className="h-5 w-5 text-red-600 dark:text-red-400" />
                        ) : (
                          <Clock className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                        )}
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full transition-all duration-500 ${
                            kycStatus.status === 'approved'
                              ? 'bg-green-500 dark:bg-green-400'
                              : kycStatus.status === 'rejected'
                              ? 'bg-red-500 dark:bg-red-400'
                              : kycStatus.status === 'draft'
                              ? 'bg-red-500 dark:bg-red-400'
                              : 'bg-yellow-500 dark:bg-yellow-400'
                          }`}
                          style={{ 
                            width: kycStatus.status === 'approved' 
                              ? '100%' 
                              : kycStatus.status === 'rejected'
                              ? '100%'
                              : kycStatus.status === 'draft'
                              ? '0%'
                              : kycStatus.hasApplication 
                              ? '25%' 
                              : '0%'
                          }}
                        ></div>
                      </div>
                      {kycStatus.status === 'draft' && (
                        <p className="text-xs text-red-600 dark:text-red-400">
                          Complete and submit your application to proceed.
                        </p>
                      )}
                    </div>
                  </div>
                  
                  {/* Progress Status */}
                  <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-900 dark:text-white">Overall Status</span>
                      <Badge className={getStatusColor(kycStatus.status || 'pending')}>
                        {kycStatus.status === 'draft' ? 'Draft Saved' : (kycStatus.status || 'Not Started')}
                      </Badge>
                    </div>
                    {kycStatus.status === 'rejected' && kycStatus.rejection_reason && (
                      <div className="mt-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                        <p className="text-sm text-red-700 dark:text-red-300">
                          <strong>Reason:</strong> {kycStatus.rejection_reason}
                        </p>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <Clock className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-300 mb-4">Start your KYC verification process</p>
                  <Button onClick={() => navigate('/kyc-application')} className="bg-blue-600 hover:bg-blue-700">
                    Begin KYC Application
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        )}
        </div>

        {/* Security & Compliance Footer - Only show for returning users */}
        {!hasTemporaryPassword() && (
        <div className="relative overflow-hidden w-full mt-12">
          {/* Background Image with Blur and Dark Overlay */}
          <div 
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{
              backgroundImage: `url('https://images.unsplash.com/photo-1563013544-824ae1b704d3?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80')`,
              filter: 'blur(2px)',
              transform: 'scale(1.1)'
            }}
          />
          
          {/* Dark Overlay for Better Readability */}
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm"></div>
          
          {/* Content */}
          <div className="relative z-10 p-8 md:p-12">
            <div className="w-full max-w-7xl mx-auto">
              {/* Header Section */}
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600/20 backdrop-blur-sm rounded-full mb-6">
                  <Shield className="h-8 w-8 text-white" />
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
                  Security & Compliance
                </h2>
                <p className="text-lg text-gray-200 max-w-2xl mx-auto">
                  Your trust is our priority. We maintain the highest standards of security and regulatory compliance to protect your data and ensure seamless banking operations.
                </p>
              </div>

              {/* Compliance Grid */}
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {/* RBI Compliance */}
                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 hover:bg-white/15 transition-all duration-300 group">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-10 h-10 bg-blue-600/30 rounded-lg flex items-center justify-center group-hover:bg-blue-600/40 transition-colors">
                      <Building2 className="h-5 w-5 text-blue-300" />
                    </div>
                    <div>
                      <h3 className="text-white font-semibold">RBI Compliant</h3>
                      <p className="text-blue-200 text-sm">Regulatory Standards</p>
                    </div>
                  </div>
                  <p className="text-gray-300 text-sm">
                    Fully compliant with Reserve Bank of India guidelines and regulations for digital banking operations.
                  </p>
                </div>

                {/* GDPR Compliance */}
                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 hover:bg-white/15 transition-all duration-300 group">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-10 h-10 bg-green-600/30 rounded-lg flex items-center justify-center group-hover:bg-green-600/40 transition-colors">
                      <Shield className="h-5 w-5 text-green-300" />
                    </div>
                    <div>
                      <h3 className="text-white font-semibold">GDPR Compliant</h3>
                      <p className="text-green-200 text-sm">Data Protection</p>
                    </div>
                  </div>
                  <p className="text-gray-300 text-sm">
                    Your personal data is protected under GDPR regulations with transparent data handling practices.
                  </p>
                </div>

                {/* SSL Encryption */}
                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 hover:bg-white/15 transition-all duration-300 group">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-10 h-10 bg-purple-600/30 rounded-lg flex items-center justify-center group-hover:bg-purple-600/40 transition-colors">
                      <Lock className="h-5 w-5 text-purple-300" />
                    </div>
                    <div>
                      <h3 className="text-white font-semibold">256-bit Encryption</h3>
                      <p className="text-purple-200 text-sm">Bank-Grade Security</p>
                    </div>
                  </div>
                  <p className="text-gray-300 text-sm">
                    Military-grade encryption ensures your data and transactions are protected at the highest level.
                  </p>
                </div>

                {/* ISO Standards */}
                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 hover:bg-white/15 transition-all duration-300 group">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-10 h-10 bg-orange-600/30 rounded-lg flex items-center justify-center group-hover:bg-orange-600/40 transition-colors">
                      <CheckCircle className="h-5 w-5 text-orange-300" />
                    </div>
                    <div>
                      <h3 className="text-white font-semibold">ISO Certified</h3>
                      <p className="text-orange-200 text-sm">Quality Standards</p>
                    </div>
                  </div>
                  <p className="text-gray-300 text-sm">
                    Certified under ISO 27001 for information security management and ISO 9001 for quality management.
                  </p>
                </div>
              </div>

              {/* Additional Security Features */}
              <div className="grid md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-400 mb-2">99.9%</div>
                  <div className="text-gray-300 text-sm">Uptime Guarantee</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-400 mb-2">24/7</div>
                  <div className="text-gray-300 text-sm">Security Monitoring</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-400 mb-2">Zero</div>
                  <div className="text-gray-300 text-sm">Security Breaches</div>
                </div>
              </div>

              {/* Call to Action */}
              <div className="text-center mt-8 pt-8 border-t border-white/20">
                <p className="text-white mb-6 text-lg font-semibold drop-shadow-lg">
                  Learn more about our security practices and compliance certifications
                </p>
                <div className="flex flex-wrap justify-center gap-6">
                  <Button 
                    size="lg"
                    variant="outline" 
                    className="border-white/60 text-white hover:bg-white/30 backdrop-blur-sm px-8 py-3 text-base font-semibold shadow-xl hover:shadow-2xl transition-all duration-300 bg-white/10"
                    onClick={() => window.open('https://www.rbi.org.in/', '_blank')}
                  >
                    RBI Guidelines
                  </Button>
                  <Button 
                    size="lg"
                    variant="outline" 
                    className="border-white/60 text-white hover:bg-white/30 backdrop-blur-sm px-8 py-3 text-base font-semibold shadow-xl hover:shadow-2xl transition-all duration-300 bg-white/10"
                    onClick={() => window.open('https://gdpr.eu/', '_blank')}
                  >
                    GDPR Information
                  </Button>
                  <Button 
                    size="lg"
                    variant="outline" 
                    className="border-white/60 text-white hover:bg-white/30 backdrop-blur-sm px-8 py-3 text-base font-semibold shadow-xl hover:shadow-2xl transition-all duration-300 bg-white/10"
                    onClick={() => window.open('https://www.iso.org/', '_blank')}
                  >
                    ISO Standards
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
        )}

      </div>
    </>
  );
};

export default CustomerDashboard; 