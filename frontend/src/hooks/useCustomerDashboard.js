import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuthStore } from '../stores/authStore';

const useCustomerDashboard = () => {
  const [dashboardData, setDashboardData] = useState({
    stats: {
      documentsUploaded: 0,
      documentsVerified: 0,
      pendingDocuments: 0,
      kycStatus: null
    },
    recentDocuments: [],
    loading: true,
    error: null
  });

  const { token, isLoading: authLoading, user } = useAuthStore();

  const fetchDashboardData = useCallback(async () => {
    // Wait for auth to finish loading
    if (authLoading) {
      return;
    }
    
    if (!token || !user) {
      setDashboardData(prev => ({
        ...prev,
        loading: false,
        error: 'Not authenticated'
      }));
      return;
    }

    try {
      setDashboardData(prev => ({ ...prev, loading: true, error: null }));

      // Fetch user's documents
      const documentsResponse = await axios.get('/api/documents/my-documents', {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Fetch KYC status
      const kycResponse = await axios.get('/api/kyc/status', {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Ensure documents is always an array
      const documents = Array.isArray(documentsResponse.data.data) 
        ? documentsResponse.data.data 
        : Array.isArray(documentsResponse.data.data?.documents) 
          ? documentsResponse.data.data.documents 
          : [];
      
      const kycStatus = kycResponse.data.data?.status || null;

      // Calculate statistics
      const stats = {
        documentsUploaded: documents.length,
        documentsVerified: documents.filter(doc => doc.status === 'approved').length,
        pendingDocuments: documents.filter(doc => doc.status === 'pending').length,
        kycStatus: kycStatus
      };

      // Get recent documents (last 5)
      const recentDocuments = documents
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 5)
        .map(doc => ({
          id: doc.id,
          name: doc.original_filename,
          status: doc.status || 'pending',
          uploadedAt: new Date(doc.created_at).toLocaleDateString(),
          type: doc.document_type
        }));

      setDashboardData({
        stats,
        recentDocuments,
        loading: false,
        error: null
      });

    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      
      // Provide more specific error messages
      let errorMessage = 'Failed to load dashboard data';
      if (error.response?.status === 401) {
        errorMessage = 'Authentication failed. Please log in again.';
      } else if (error.response?.status === 403) {
        errorMessage = 'Access denied. Please check your permissions.';
      } else if (error.response?.status >= 500) {
        errorMessage = 'Server error. Please try again later.';
      } else if (!error.response) {
        errorMessage = 'Network error. Please check your connection.';
      }
      
      setDashboardData(prev => ({
        ...prev,
        loading: false,
        error: errorMessage
      }));
    }
  }, [token, authLoading, user]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  return {
    ...dashboardData,
    refetch: fetchDashboardData
  };
};

export default useCustomerDashboard; 