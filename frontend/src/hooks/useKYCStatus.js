import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuthStore } from '../stores/authStore';

export const useKYCStatus = () => {
  const [kycStatus, setKycStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { token } = useAuthStore();

  const checkKYCStatus = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await axios.get('/api/kyc/status', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.data.success) {
        setKycStatus(response.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to check KYC status');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    checkKYCStatus();
  }, [checkKYCStatus, token]);

  const canUploadDocuments = kycStatus?.hasApplication && kycStatus?.status !== 'draft' && kycStatus?.status !== 'not_started' && (kycStatus?.status === 'pending' || kycStatus?.status === 'submitted' || kycStatus?.status === 'under_review' || kycStatus?.status === 'approved' || kycStatus?.status === 'application_submitted');

  return {
    kycStatus,
    loading,
    error,
    canUploadDocuments,
    refetch: checkKYCStatus
  };
}; 