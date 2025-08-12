import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { CheckCircle, FileText, BarChart3, Users, RefreshCw, Clock, XCircle, Key, X, Shield, Building2, Lock } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { useToast } from '../hooks/useToast';
import axios from 'axios';

const VerifierDashboard = () => {
  const { token, user, hasTemporaryPassword } = useAuthStore();
  const { toast } = useToast();
  
  // Check if user should see temporary password alert (new SSO users)
  const [showTempPasswordAlert, setShowTempPasswordAlert] = useState(() => {
    return hasTemporaryPassword();
  });

  // Timer for reappearing alert after "Remind Me Later"
  const [remindLaterTimer, setRemindLaterTimer] = useState(null);

  // Handle "Remind Me Later" click
  const handleRemindLater = () => {
    setShowTempPasswordAlert(false);
    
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
    window.location.href = '/profile';
  };

  // Cleanup timer on component unmount
  useEffect(() => {
    return () => {
      if (remindLaterTimer) {
        clearTimeout(remindLaterTimer);
      }
    };
  }, [remindLaterTimer]);
  const [stats, setStats] = useState({
    total_documents: 0,
    pending_documents: 0,
    approved_documents: 0,
    rejected_documents: 0,
    avg_match_score: 0
  });
  const [recentVerifications, setRecentVerifications] = useState([]);
  const [verifierStats, setVerifierStats] = useState({
    total_verified: 0,
    approved_count: 0,
    rejected_count: 0,
    avg_match_score: 0
  });
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/verifier/dashboard', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        const { overall_stats, recent_verifications, verifier_stats } = response.data.data;
        setStats(overall_stats);
        setRecentVerifications(recent_verifications);
        setVerifierStats(verifier_stats);
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      toast({
        title: "Error",
        description: "Failed to load dashboard data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [token, toast]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
      case 'rejected':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400';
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
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Verifier Dashboard</h1>
              <p className="text-gray-600 dark:text-gray-300">Manage KYC document verification</p>
            </div>
            <Button
              variant="outline"
              onClick={fetchDashboardData}
              disabled={loading}
              className="flex items-center space-x-2"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </Button>
          </div>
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
                        For your security, please change your temporary password immediately. 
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <Clock className="h-5 w-5 text-yellow-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Pending</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {loading ? '...' : stats.pending_documents}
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
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Approved</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {loading ? '...' : stats.approved_documents}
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
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Rejected</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {loading ? '...' : stats.rejected_documents}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <FileText className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {loading ? '...' : stats.total_documents}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <CardTitle>Document Verification</CardTitle>
              </div>
              <CardDescription>
                Review and verify uploaded documents
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Review documents with AI-powered analysis and side-by-side comparison.
              </p>
              <Link to="/verification">
                <Button className="w-full">
                  {stats.pending_documents > 0 ? `Verify ${stats.pending_documents} Documents` : 'Start Verification'}
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-center space-x-2">
                <BarChart3 className="h-5 w-5 text-blue-600" />
                <CardTitle>Your Performance</CardTitle>
              </div>
              <CardDescription>
                Your verification statistics
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Total Verified:</span>
                  <span className="font-medium text-gray-900 dark:text-white">{verifierStats.total_verified}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Approved:</span>
                  <span className="font-medium text-green-600 dark:text-green-400">{verifierStats.approved_count}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Rejected:</span>
                  <span className="font-medium text-red-600 dark:text-red-400">{verifierStats.rejected_count}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Avg Match Score:</span>
                  <span className="font-medium text-gray-900 dark:text-white">{verifierStats.avg_match_score}%</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-center space-x-2">
                <Users className="h-5 w-5 text-purple-600" />
                <CardTitle>KYC Applications</CardTitle>
              </div>
              <CardDescription>
                Review complete KYC applications
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Review and approve complete KYC applications with all required documents.
              </p>
              <Link to="/kyc-applications-review">
                <Button variant="outline" className="w-full">Review Applications</Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8">
          <Card>
            <CardHeader>
              <CardTitle>Recent Verifications</CardTitle>
              <CardDescription>Latest verification activities</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8">
                  <RefreshCw className="h-8 w-8 text-gray-400 dark:text-gray-500 mx-auto animate-spin mb-2" />
                  <p className="text-gray-500 dark:text-gray-400">Loading recent verifications...</p>
                </div>
              ) : recentVerifications.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-8 w-8 text-gray-400 dark:text-gray-500 mx-auto mb-2" />
                  <p className="text-gray-500 dark:text-gray-400">No recent verifications</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentVerifications.map((verification) => (
                    <div key={verification.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <span className="text-xl">{getDocumentTypeIcon(verification.document_type)}</span>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{verification.document_type.toUpperCase()} Verification</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {verification.customer_name} • {verification.verifier_name} • {new Date(verification.updated_at).toLocaleString()}
                          </p>
                          {verification.match_score && (
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              Match Score: {verification.match_score}%
                            </p>
                          )}
                        </div>
                      </div>
                                              <Badge className={getStatusColor(verification.status)}>
                          {verification.status}
                        </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>


      </div>

      {/* Enhanced Security & Compliance Footer - Full Width */}
      <div className="relative overflow-hidden w-full">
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
              <p className="text-gray-300 mb-6 text-lg font-medium">
                Learn more about our security practices and compliance certifications
              </p>
              <div className="flex flex-wrap justify-center gap-6">
                <Button 
                  size="lg"
                  variant="outline" 
                  className="border-white/40 text-white hover:bg-white/20 backdrop-blur-sm px-8 py-3 text-base font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
                  onClick={() => window.open('https://www.rbi.org.in/', '_blank')}
                >
                  RBI Guidelines
                </Button>
                <Button 
                  size="lg"
                  variant="outline" 
                  className="border-white/40 text-white hover:bg-white/20 backdrop-blur-sm px-8 py-3 text-base font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
                  onClick={() => window.open('https://gdpr.eu/', '_blank')}
                >
                  GDPR Information
                </Button>
                <Button 
                  size="lg"
                  variant="outline" 
                  className="border-white/40 text-white hover:bg-white/20 backdrop-blur-sm px-8 py-3 text-base font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
                  onClick={() => window.open('https://www.iso.org/', '_blank')}
                >
                  ISO Standards
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VerifierDashboard; 