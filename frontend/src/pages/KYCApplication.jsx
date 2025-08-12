import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { 
  FileText, 
  User, 
  Phone, 
  MapPin, 
  Building2,
  AlertCircle,
  Save,
  CheckCircle,
  Key,
  X
} from 'lucide-react';
import { useToast } from '../hooks/useToast';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useKYCStatus } from '../hooks/useKYCStatus';
import axios from 'axios';

const KYCApplication = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { token, user, updateProfile, hasTemporaryPassword } = useAuthStore();
  const { refetch: refetchKYCStatus } = useKYCStatus();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [showErrors, setShowErrors] = useState(false);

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
    navigate('/profile');
  };

  // Cleanup timer on component unmount
  useEffect(() => {
    return () => {
      if (remindLaterTimer) {
        clearTimeout(remindLaterTimer);
      }
    };
  }, [remindLaterTimer]);

  // Function to format date for display
  const formatDateForDisplay = (dateString) => {
    if (!dateString) return '';
    
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleDateString('en-US', { month: 'long' });
    const year = date.getFullYear();
    
    // Add ordinal suffix to day
    const getOrdinalSuffix = (day) => {
      if (day > 3 && day < 21) return 'th';
      switch (day % 10) {
        case 1: return 'st';
        case 2: return 'nd';
        case 3: return 'rd';
        default: return 'th';
      }
    };
    
    return `${day}${getOrdinalSuffix(day)} ${month} ${year}`;
  };

  const [autoSaveTimer, setAutoSaveTimer] = useState(null);
  const [lastSavedData, setLastSavedData] = useState(null);
  const [autoSaveStatus, setAutoSaveStatus] = useState('idle'); // 'idle', 'saving', 'saved', 'error'
  const [formData, setFormData] = useState({
    // Personal Information
    fullName: '',
    dateOfBirth: '',
    gender: '',
    nationality: '',
    maritalStatus: '',
    
    // Contact Information
    email: '',
    phone: '',
    alternatePhone: '',
    
    // Address Information
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    pincode: '',
    country: '',
    addressType: '',
    
    // Employment Information
    occupation: '',
    employerName: '',
    employerAddress: '',
    annualIncome: '',
    
    // Additional Information
    sourceOfFunds: '',
    purposeOfAccount: '',
    expectedMonthlyTransactions: '',
    
    // Declaration
    agreeToTerms: false,
    agreeToDataProcessing: false
  });



  // Fetch existing KYC application data and populate email from user data
  useEffect(() => {
    const fetchKYCData = async () => {
      try {
        const response = await axios.get('/api/kyc/application', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (response.data.success && response.data.data) {
          const kycData = response.data.data;
          const personalInfo = kycData.personal_info || {};
          const addressInfo = kycData.address_info || {};
          
          setFormData({
            // Personal Information
            fullName: personalInfo.fullName || '',
            dateOfBirth: personalInfo.dateOfBirth || '',
            gender: personalInfo.gender || '',
            nationality: personalInfo.nationality || '',
            maritalStatus: personalInfo.maritalStatus || '',
            
            // Contact Information
            email: personalInfo.email || user?.email || '',
            phone: personalInfo.phone || '',
            alternatePhone: personalInfo.alternatePhone || '',
            
            // Address Information
            addressLine1: addressInfo.addressLine1 || '',
            addressLine2: addressInfo.addressLine2 || '',
            city: addressInfo.city || '',
            state: addressInfo.state || '',
            pincode: addressInfo.pincode || '',
            country: addressInfo.country || '',
            addressType: addressInfo.addressType || '',
            
            // Employment Information
            occupation: personalInfo.occupation || '',
            employerName: personalInfo.employerName || '',
            employerAddress: personalInfo.employerAddress || '',
            annualIncome: personalInfo.annualIncome || '',
            
            // Additional Information
            sourceOfFunds: personalInfo.sourceOfFunds || '',
            purposeOfAccount: personalInfo.purposeOfAccount || '',
            expectedMonthlyTransactions: personalInfo.expectedMonthlyTransactions || '',
            
            // Declaration
            agreeToTerms: false,
            agreeToDataProcessing: false
          });
        } else {
          // If no KYC application exists, populate email from user data
          setFormData(prev => ({
            ...prev,
            email: user?.email || ''
          }));
        }
      } catch (error) {
        // If no KYC application exists, populate email from user data
        console.log('No existing KYC application found');
        setFormData(prev => ({
          ...prev,
          email: user?.email || ''
        }));
      }
    };

    fetchKYCData();
  }, [token, user]);

  // Cleanup auto-save timer on unmount
  useEffect(() => {
    return () => {
      if (autoSaveTimer) {
        clearTimeout(autoSaveTimer);
      }
    };
  }, [autoSaveTimer]);

  // Auto-save function
  const autoSave = async (data) => {
    try {
      setAutoSaveStatus('saving');
      const response = await axios.post('/api/kyc/draft', data, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setLastSavedData(data);
        setAutoSaveStatus('saved');
        
        // Clear saved status after 3 seconds
        setTimeout(() => {
          setAutoSaveStatus('idle');
        }, 3000);
      }
    } catch (error) {
      console.error('Auto-save failed:', error);
      
      // Don't show error for 409 conflicts (race conditions) or if it's just a duplicate save
      if (error.response?.status === 409) {
        // This is likely a race condition, just mark as saved
        setLastSavedData(data);
        setAutoSaveStatus('saved');
        setTimeout(() => {
          setAutoSaveStatus('idle');
        }, 3000);
      } else {
        setAutoSaveStatus('error');
        
        // Clear error status after 5 seconds
        setTimeout(() => {
          setAutoSaveStatus('idle');
        }, 5000);
      }
    }
  };

  // Debounced auto-save function
  const debouncedAutoSave = (data) => {
    // Clear existing timer
    if (autoSaveTimer) {
      clearTimeout(autoSaveTimer);
    }
    
    // Set new timer for 3 seconds (increased to reduce frequency)
    const timer = setTimeout(() => {
      // Only save if data is actually different from last saved
      if (JSON.stringify(data) !== JSON.stringify(lastSavedData)) {
        autoSave(data);
      }
    }, 3000);
    
    setAutoSaveTimer(timer);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    const newFormData = {
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    };
    
    setFormData(newFormData);
    
    // Clear error for this field when user starts typing
    if (showErrors && errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
    
    // Trigger auto-save if data has changed and has meaningful content
    if (JSON.stringify(newFormData) !== JSON.stringify(lastSavedData)) {
      // Only auto-save if there's meaningful data (not just empty fields)
      const hasMeaningfulData = Object.values(newFormData).some(value => 
        value && typeof value === 'string' && value.trim().length > 0
      );
      
      if (hasMeaningfulData) {
        debouncedAutoSave(newFormData);
      }
    }
  };

  const validateForm = () => {
    const newErrors = {};
    const requiredFields = [
      'fullName', 'dateOfBirth', 'gender', 'nationality', 'email', 
      'phone', 'addressLine1', 'city', 'state', 'pincode', 'country',
      'occupation', 'sourceOfFunds', 'purposeOfAccount'
    ];

    // Check required fields
    requiredFields.forEach(field => {
      if (!formData[field]) {
        newErrors[field] = `${field.replace(/([A-Z])/g, ' $1').toLowerCase()} is required`;
      }
    });

    // Check declarations
    if (!formData.agreeToTerms) {
      newErrors.agreeToTerms = 'You must agree to the terms';
    }
    if (!formData.agreeToDataProcessing) {
      newErrors.agreeToDataProcessing = 'You must agree to data processing';
    }

    // Email validation
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Phone validation
    if (formData.phone && !/^(\+91[-\s]?)?[789]\d{9}$/.test(formData.phone)) {
      newErrors.phone = 'Please enter a valid Indian phone number';
    }

    // Pincode validation
    if (formData.pincode && !/^\d{6}$/.test(formData.pincode)) {
      newErrors.pincode = 'Please enter a valid 6-digit pincode';
    }

    setErrors(newErrors);
    setShowErrors(true);

    if (Object.keys(newErrors).length > 0) {
      toast({
        title: "Validation Errors",
        description: "Please fix the errors highlighted below",
        variant: "destructive"
      });
      return false;
    }

    return true;
  };

  const renderInputField = (name, label, type = 'text', placeholder = '', required = false, options = null) => {
    const hasError = showErrors && errors[name];
    
    return (
      <div>
        <Label htmlFor={name} className={`flex items-center space-x-2 ${required ? 'after:content-["*"] after:text-red-500' : ''}`}>
          <span>{label}</span>
          {hasError && <AlertCircle className="h-4 w-4 text-red-500" />}
        </Label>
        {type === 'select' ? (
          <select
            id={name}
            name={name}
            value={formData[name]}
            onChange={handleInputChange}
            className={`mt-1 block w-full rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600 ${
              hasError 
                ? 'border-red-300 dark:border-red-400 text-red-900 dark:text-red-200 placeholder-red-300 focus:ring-red-500 focus:border-red-500' 
                : ''
            }`}
          >
            <option value="" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">Select {label}</option>
            {options?.map(option => (
              <option key={option.value} value={option.value} className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
                {option.label}
              </option>
            ))}
          </select>
        ) : type === 'textarea' ? (
          <textarea
            id={name}
            name={name}
            value={formData[name]}
            onChange={handleInputChange}
            rows={3}
            placeholder={placeholder}
            className={`mt-1 block w-full rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600 placeholder-gray-500 dark:placeholder-gray-400 ${
              hasError 
                ? 'border-red-300 dark:border-red-400 text-red-900 dark:text-red-200 placeholder-red-300 focus:ring-red-500 focus:border-red-500' 
                : ''
            }`}
          />
        ) : type === 'date' ? (
          <div className="relative">
            <input
              id={name}
              name={name}
              type="date"
              value={formData[name]}
              onChange={handleInputChange}
              className={`mt-1 block w-full rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600 ${
                hasError 
                  ? 'border-red-300 dark:border-red-400 text-red-900 dark:text-red-200 focus:ring-red-500 focus:border-red-500' 
                  : ''
              }`}
            />
            {formData[name] && (
              <div className="mt-2 p-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md">
                <div className="text-sm font-medium text-blue-900 dark:text-blue-100">
                  Selected Date: {formatDateForDisplay(formData[name])}
                </div>
              </div>
            )}
          </div>
        ) : (
          <Input
            id={name}
            name={name}
            type={type}
            value={formData[name]}
            onChange={handleInputChange}
            placeholder={placeholder}
            className={`mt-1 ${hasError ? 'border-red-300 focus:ring-red-500 focus:border-red-500' : ''}`}
          />
        )}
        {hasError && (
          <p className="mt-1 text-sm text-red-600 flex items-center space-x-1">
            <AlertCircle className="h-4 w-4" />
            <span>{errors[name]}</span>
          </p>
        )}
      </div>
    );
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      // Check if email has changed and update user profile if needed
      if (formData.email !== user?.email) {
        try {
          await updateProfile({ email: formData.email });
          toast({
            title: "Email Updated",
            description: "Your email address has been updated in your profile.",
          });
        } catch (profileError) {
          console.error('Failed to update email in profile:', profileError);
          // Continue with KYC submission even if profile update fails
        }
      }

      const response = await axios.post('/api/kyc/application', formData, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.data.success) {
        toast({
          title: "KYC Application Submitted",
          description: "Your KYC application has been submitted successfully. Redirecting to document upload...",
        });
        
        // Refresh KYC status first, then navigate
        await refetchKYCStatus();
        
        // Navigate to document upload page
        navigate('/upload');
      }
    } catch (error) {
      const errorMessage = error.response?.data?.error?.message || "Failed to submit KYC application";
      toast({
        title: "Submission Failed",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveDraft = async () => {
    setLoading(true);
    try {
      // Check if email has changed and update user profile if needed
      if (formData.email !== user?.email) {
        try {
          await updateProfile({ email: formData.email });
          toast({
            title: "Email Updated",
            description: "Your email address has been updated in your profile.",
          });
        } catch (profileError) {
          console.error('Failed to update email in profile:', profileError);
          // Continue with draft save even if profile update fails
        }
      }

      const response = await axios.post('/api/kyc/draft', formData, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.data.success) {
        setLastSavedData(formData);
        toast({
          title: "Draft Saved",
          description: "Your KYC application draft has been saved successfully.",
        });
      }
    } catch (error) {
      console.error('Manual save draft error:', error);
      
      // Handle 409 conflicts gracefully
      if (error.response?.status === 409) {
        setLastSavedData(formData);
        toast({
          title: "Draft Saved",
          description: "Your KYC application draft has been saved successfully.",
        });
      } else {
        const errorMessage = error.response?.data?.error?.message || "Failed to save draft. Please try again.";
        toast({
          title: "Save Failed",
          description: errorMessage,
          variant: "destructive"
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">KYC Application</h1>
              <p className="text-gray-600 dark:text-gray-300">Complete your KYC application form for account verification</p>
            </div>
            <div className="flex items-center space-x-4">
              {/* Auto-save status indicator */}
              <div className="flex items-center space-x-2">
                {autoSaveStatus === 'saving' && (
                  <div className="flex items-center space-x-2 text-yellow-600 dark:text-yellow-400">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-yellow-600"></div>
                    <span className="text-sm">Saving...</span>
                  </div>
                )}
                {autoSaveStatus === 'saved' && (
                  <div className="flex items-center space-x-2 text-green-600 dark:text-green-400">
                    <CheckCircle className="h-4 w-4" />
                    <span className="text-sm">Saved</span>
                  </div>
                )}
                {autoSaveStatus === 'error' && (
                  <div className="flex items-center space-x-2 text-red-600 dark:text-red-400">
                    <AlertCircle className="h-4 w-4" />
                    <span className="text-sm">Save failed</span>
                  </div>
                )}
              </div>
              <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400">
                <FileText className="h-4 w-4 mr-1" />
                Step 1 of 2
              </Badge>
            </div>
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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Progress Indicator */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Application Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center">
                      1
                    </div>
                    <div>
                      <p className="font-medium dark:text-white">KYC Application</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Personal & Address Details</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 rounded-full flex items-center justify-center">
                      2
                    </div>
                    <div>
                      <p className="font-medium text-gray-500 dark:text-gray-400">Document Upload</p>
                      <p className="text-sm text-gray-400 dark:text-gray-500">Identity & Address Proof</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* KYC Form */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <User className="h-5 w-5" />
                  <span>Personal Information</span>
                </CardTitle>
                <CardDescription>
                  Please provide your complete personal details
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {renderInputField('fullName', 'Full Name', 'text', 'Enter your full name', true)}
                  {renderInputField('dateOfBirth', 'Date of Birth', 'date', '', true)}
                  {renderInputField('gender', 'Gender', 'select', '', true, [
                    { value: 'male', label: 'Male' },
                    { value: 'female', label: 'Female' },
                    { value: 'other', label: 'Other' }
                  ])}
                  {renderInputField('nationality', 'Nationality', 'select', '', true, [
                    { value: 'indian', label: 'Indian' },
                    { value: 'american', label: 'American' },
                    { value: 'british', label: 'British' },
                    { value: 'canadian', label: 'Canadian' },
                    { value: 'australian', label: 'Australian' },
                    { value: 'german', label: 'German' },
                    { value: 'french', label: 'French' },
                    { value: 'japanese', label: 'Japanese' },
                    { value: 'chinese', label: 'Chinese' },
                    { value: 'singaporean', label: 'Singaporean' },
                    { value: 'other', label: 'Other' }
                  ])}
                  {renderInputField('maritalStatus', 'Marital Status', 'select', '', false, [
                    { value: 'single', label: 'Single' },
                    { value: 'married', label: 'Married' },
                    { value: 'divorced', label: 'Divorced' },
                    { value: 'widowed', label: 'Widowed' }
                  ])}
                </div>
              </CardContent>
            </Card>

            {/* Contact Information */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Phone className="h-5 w-5" />
                  <span>Contact Information</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {renderInputField('email', 'Email Address', 'email', 'your.email@example.com', true)}
                  {renderInputField('phone', 'Phone Number', 'text', '+91-9876543210', true)}
                  {renderInputField('alternatePhone', 'Alternate Phone', 'text', '+91-9876543211', false)}
                </div>
              </CardContent>
            </Card>

            {/* Address Information */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <MapPin className="h-5 w-5" />
                  <span>Address Information</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4">
                    {renderInputField('addressLine1', 'Address Line 1', 'text', 'e.g., 123 Main Street, Apartment 4B', true)}
                    {renderInputField('addressLine2', 'Address Line 2', 'text', 'e.g., Building Name, Landmark (Optional)', false)}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {renderInputField('city', 'City', 'text', 'e.g., Mumbai', true)}
                    {renderInputField('state', 'State', 'text', 'e.g., Maharashtra', true)}
                    {renderInputField('pincode', 'Pincode', 'text', '400001', true)}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {renderInputField('country', 'Country', 'text', 'e.g., India', true)}
                    {renderInputField('addressType', 'Address Type', 'select', '', false, [
                      { value: 'residential', label: 'Residential' },
                      { value: 'office', label: 'Office' },
                      { value: 'temporary', label: 'Temporary' }
                    ])}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Employment Information */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Building2 className="h-5 w-5" />
                  <span>Employment Information</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {renderInputField('occupation', 'Occupation', 'text', 'e.g., Software Engineer', true)}
                  {renderInputField('employerName', 'Employer Name', 'text', 'e.g., Tech Corp Ltd', false)}
                  {renderInputField('annualIncome', 'Annual Income', 'text', 'e.g., 500000', false)}
                </div>
              </CardContent>
            </Card>

            {/* Additional Information */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle>Additional Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {renderInputField('sourceOfFunds', 'Source of Funds', 'select', '', true, [
                    { value: 'salary', label: 'Salary' },
                    { value: 'business', label: 'Business' },
                    { value: 'investment', label: 'Investment' },
                    { value: 'inheritance', label: 'Inheritance' },
                    { value: 'other', label: 'Other' }
                  ])}
                  {renderInputField('purposeOfAccount', 'Purpose of Account', 'select', '', true, [
                    { value: 'personal', label: 'Personal' },
                    { value: 'business', label: 'Business' },
                    { value: 'investment', label: 'Investment' },
                    { value: 'savings', label: 'Savings' },
                    { value: 'other', label: 'Other' }
                  ])}
                </div>
              </CardContent>
            </Card>

            

            {/* Declaration */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle>Declaration</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <input
                      type="checkbox"
                      id="agreeToTerms"
                      name="agreeToTerms"
                      checked={formData.agreeToTerms}
                      onChange={handleInputChange}
                      className={`mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 dark:border-gray-600 rounded ${
                        showErrors && errors.agreeToTerms ? 'border-red-300 dark:border-red-400' : ''
                      }`}
                    />
                    <div className="flex-1">
                      <Label htmlFor="agreeToTerms" className="text-sm flex items-center space-x-2">
                        <span>I declare that all the information provided above is true and correct to the best of my knowledge. *</span>
                        {showErrors && errors.agreeToTerms && <AlertCircle className="h-4 w-4 text-red-500" />}
                      </Label>
                      {showErrors && errors.agreeToTerms && (
                        <p className="mt-1 text-sm text-red-600 flex items-center space-x-1">
                          <AlertCircle className="h-4 w-4" />
                          <span>{errors.agreeToTerms}</span>
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <input
                      type="checkbox"
                      id="agreeToDataProcessing"
                      name="agreeToDataProcessing"
                      checked={formData.agreeToDataProcessing}
                      onChange={handleInputChange}
                      className={`mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 dark:border-gray-600 rounded ${
                        showErrors && errors.agreeToDataProcessing ? 'border-red-300 dark:border-red-400' : ''
                      }`}
                    />
                    <div className="flex-1">
                      <Label htmlFor="agreeToDataProcessing" className="text-sm flex items-center space-x-2">
                        <span>I agree to the processing of my personal data for KYC verification purposes as per applicable regulations. *</span>
                        {showErrors && errors.agreeToDataProcessing && <AlertCircle className="h-4 w-4 text-red-500" />}
                      </Label>
                      {showErrors && errors.agreeToDataProcessing && (
                        <p className="mt-1 text-sm text-red-600 flex items-center space-x-1">
                          <AlertCircle className="h-4 w-4" />
                          <span>{errors.agreeToDataProcessing}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="mt-6 flex justify-end space-x-4">
              <Button
                variant="outline"
                onClick={handleSaveDraft}
                disabled={loading}
              >
                Save Draft
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={loading}
                className="flex items-center space-x-2"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>Submit Application</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default KYCApplication; 