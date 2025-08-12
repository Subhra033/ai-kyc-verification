import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertTriangle,
  AlertCircle,
  User,
  Calendar,
  FileText,
  Shield,
  Eye,
  EyeOff
} from 'lucide-react';
import { Button } from './ui/button';

const GeminiVerificationResult = ({ verification, customerData, geminiAnalysis }) => {
  const [showDetails, setShowDetails] = React.useState(false);

  const getStatusIcon = (status) => {
    switch (status) {
      case 'accepted':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'rejected':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'in_progress':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      case 'pending':
        return <AlertCircle className="h-5 w-5 text-gray-500" />;
      case 'error':
        return <AlertTriangle className="h-5 w-5 text-red-500" />;
      default:
        return <AlertCircle className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'accepted':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'rejected':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'in_progress':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'pending':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'error':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'accepted':
        return 'Document Accepted';
      case 'rejected':
        return 'Document Rejected';
      case 'in_progress':
        return 'Under Review';
      case 'pending':
        return 'Pending Verification';
      case 'error':
        return 'Verification Error';
      default:
        return 'Unknown Status';
    }
  };

  const getQualityColor = (quality) => {
    switch (quality) {
      case 'excellent':
        return 'text-green-600';
      case 'good':
        return 'text-blue-600';
      case 'fair':
        return 'text-yellow-600';
      case 'poor':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  if (!verification) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-gray-500" />
            Verification Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-500">No verification data available</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {getStatusIcon(verification.verification_status)}
            <CardTitle>AI Verification Result</CardTitle>
          </div>
          <Badge className={getStatusColor(verification.verification_status)}>
            {getStatusText(verification.verification_status)}
          </Badge>
        </div>
        <CardDescription>
          Gemini AI analysis and verification results
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Confidence Score */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">AI Confidence Score</span>
            <span className="text-sm font-bold">
              {verification.confidence_score?.toFixed(1) || 0}%
            </span>
          </div>
          <Progress 
            value={verification.confidence_score || 0} 
            className="h-2"
          />
          {verification.confidence_score < 70 && (
            <p className="text-sm text-yellow-600 flex items-center gap-1">
              <AlertTriangle className="h-4 w-4" />
              Low confidence - Please upload a clearer image
            </p>
          )}
        </div>

        {/* Match Percentage */}
        {verification.match_percentage !== undefined && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Data Match Percentage</span>
              <span className="text-sm font-bold">
                {verification.match_percentage?.toFixed(1) || 0}%
              </span>
            </div>
            <Progress 
              value={verification.match_percentage || 0} 
              className="h-2"
            />
          </div>
        )}

        {/* Quality Assessment */}
        {verification.quality_assessment && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium">Document Quality</h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="flex items-center gap-2">
                <span>Overall Quality:</span>
                <span className={getQualityColor(verification.quality_assessment.overall_quality)}>
                  {verification.quality_assessment.overall_quality}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span>Readability:</span>
                <span className={getQualityColor(verification.quality_assessment.readability)}>
                  {verification.quality_assessment.readability}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Extracted Data */}
        {verification.extracted_data && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium">Extracted Information</h4>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowDetails(!showDetails)}
                className="h-6 px-2"
              >
                {showDetails ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                {showDetails ? 'Hide' : 'Show'} Details
              </Button>
            </div>
            
            {showDetails && (
              <div className="space-y-2 p-3 bg-gray-50 rounded-md">
                {verification.extracted_data.name && (
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-4 w-4 text-gray-500" />
                    <span className="font-medium">Name:</span>
                    <span>{verification.extracted_data.name}</span>
                  </div>
                )}
                
                {verification.extracted_data.date_of_birth && (
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="h-4 w-4 text-gray-500" />
                    <span className="font-medium">Date of Birth:</span>
                    <span>{verification.extracted_data.date_of_birth}</span>
                  </div>
                )}
                
                {verification.extracted_data.pan_number && (
                  <div className="flex items-center gap-2 text-sm">
                    <FileText className="h-4 w-4 text-gray-500" />
                    <span className="font-medium">PAN Number:</span>
                    <span>{verification.extracted_data.pan_number}</span>
                  </div>
                )}
                
                {verification.extracted_data.aadhar_number && (
                  <div className="flex items-center gap-2 text-sm">
                    <Shield className="h-4 w-4 text-gray-500" />
                    <span className="font-medium">Aadhaar Number:</span>
                    <span>{verification.extracted_data.aadhar_number}</span>
                  </div>
                )}
                
                {verification.extracted_data.father_name && (
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-4 w-4 text-gray-500" />
                    <span className="font-medium">Father's Name:</span>
                    <span>{verification.extracted_data.father_name}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Acceptance Reasons */}
        {verification.acceptance_reasons && verification.acceptance_reasons.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-green-700 flex items-center gap-1">
              <CheckCircle className="h-4 w-4" />
              Verification Passed
            </h4>
            <ul className="space-y-1">
              {verification.acceptance_reasons.map((reason, index) => (
                <li key={index} className="text-sm text-green-600 flex items-start gap-2">
                  <span className="text-green-500 mt-0.5">•</span>
                  {reason}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Rejection Reasons */}
        {verification.rejection_reasons && verification.rejection_reasons.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-red-700 flex items-center gap-1">
              <XCircle className="h-4 w-4" />
              Issues Found
            </h4>
            <ul className="space-y-1">
              {verification.rejection_reasons.map((reason, index) => (
                <li key={index} className="text-sm text-red-600 flex items-start gap-2">
                  <span className="text-red-500 mt-0.5">•</span>
                  {reason}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Verification Results */}
        {verification.verification_results && Object.keys(verification.verification_results).length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium">Field Verification Results</h4>
            <div className="space-y-1">
              {Object.entries(verification.verification_results).map(([field, result]) => (
                <div key={field} className="flex items-center justify-between text-sm">
                  <span className="capitalize">{field.replace(/_/g, ' ')}:</span>
                  <div className="flex items-center gap-1">
                    {result.status === 'matched' ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : result.status === 'mismatch' ? (
                      <XCircle className="h-4 w-4 text-red-500" />
                    ) : result.status === 'valid_format' ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-500" />
                    )}
                    <span className={result.status === 'matched' || result.status === 'valid_format' ? 'text-green-600' : 'text-red-600'}>
                      {result.status === 'matched' ? 'Matched' : 
                       result.status === 'mismatch' ? 'Mismatch' :
                       result.status === 'valid_format' ? 'Valid Format' :
                       result.status === 'invalid_format' ? 'Invalid Format' : result.status}
                    </span>
                    {result.similarity && (
                      <span className="text-xs text-gray-500">
                        ({result.similarity.toFixed(1)}%)
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Customer Data Comparison */}
        {customerData && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium">Customer Information</h4>
            <div className="p-3 bg-blue-50 rounded-md space-y-1">
              <div className="flex items-center gap-2 text-sm">
                <User className="h-4 w-4 text-blue-500" />
                <span className="font-medium">Name:</span>
                <span>{customerData.full_name}</span>
              </div>
              {customerData.date_of_birth && (
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-blue-500" />
                  <span className="font-medium">Date of Birth:</span>
                  <span>{customerData.date_of_birth}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default GeminiVerificationResult;
