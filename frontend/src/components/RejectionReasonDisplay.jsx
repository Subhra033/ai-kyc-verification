import React from 'react';
import { Badge } from './ui/badge';
import { AlertTriangle, FileText, Clock, Shield, XCircle } from 'lucide-react';

const RejectionReasonDisplay = ({ verificationNotes, matchScore, reviewedAt }) => {
  // Parse rejection reasons from verification notes
  const parseRejectionReasons = (notes) => {
    if (!notes) return { reasons: [], additionalNotes: '' };
    
    const lines = notes.split('\n');
    const reasons = [];
    let additionalNotes = '';
    
    lines.forEach(line => {
      if (line.startsWith('Rejection Reasons:')) {
        const reasonText = line.replace('Rejection Reasons:', '').trim();
        if (reasonText) {
          reasons.push(...reasonText.split(',').map(r => r.trim()));
        }
      } else if (line.startsWith('Additional Notes:')) {
        additionalNotes = line.replace('Additional Notes:', '').trim();
      } else if (line.trim() && !line.startsWith('Match Score:')) {
        additionalNotes += (additionalNotes ? '\n' : '') + line.trim();
      }
    });
    
    return { reasons, additionalNotes };
  };

  const { reasons, additionalNotes } = parseRejectionReasons(verificationNotes);

  // Map reason IDs to display names and icons
  const reasonDisplayMap = {
    'blurry_image': { label: 'Blurry or Low Quality Image', icon: FileText, color: 'bg-red-100 text-red-800' },
    'incomplete_document': { label: 'Incomplete Document', icon: FileText, color: 'bg-orange-100 text-orange-800' },
    'expired_document': { label: 'Expired Document', icon: Clock, color: 'bg-yellow-100 text-yellow-800' },
    'damaged_document': { label: 'Damaged or Illegible', icon: XCircle, color: 'bg-red-100 text-red-800' },
    'wrong_document_type': { label: 'Wrong Document Type', icon: FileText, color: 'bg-purple-100 text-purple-800' },
    'duplicate_upload': { label: 'Duplicate Document', icon: FileText, color: 'bg-blue-100 text-blue-800' },
    'information_mismatch': { label: 'Information Mismatch', icon: Shield, color: 'bg-indigo-100 text-indigo-800' },
    'forged_document': { label: 'Suspected Forgery', icon: AlertTriangle, color: 'bg-red-100 text-red-800' },
    'poor_lighting': { label: 'Poor Lighting/Shadows', icon: FileText, color: 'bg-gray-100 text-gray-800' },
    'cut_off_content': { label: 'Content Cut Off', icon: FileText, color: 'bg-red-100 text-red-800' }
  };

  if (!verificationNotes) return null;

  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
      <div className="flex items-start space-x-3">
        <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
        <div className="flex-1">
          <h4 className="font-medium text-red-900 mb-3">Document Rejected</h4>
          
          {/* Rejection Reasons */}
          {reasons.length > 0 && (
            <div className="mb-3">
              <h5 className="text-sm font-medium text-red-800 mb-2">Rejection Reasons:</h5>
              <div className="flex flex-wrap gap-2">
                {reasons.map((reason, index) => {
                  const reasonInfo = reasonDisplayMap[reason] || { 
                    label: reason, 
                    icon: AlertTriangle, 
                    color: 'bg-red-100 text-red-800' 
                  };
                  const IconComponent = reasonInfo.icon;
                  
                  return (
                    <Badge 
                      key={index} 
                      className={`${reasonInfo.color} border-0 flex items-center space-x-1`}
                    >
                      <IconComponent className="h-3 w-3" />
                      <span>{reasonInfo.label}</span>
                    </Badge>
                  );
                })}
              </div>
            </div>
          )}
          
          {/* Additional Notes */}
          {additionalNotes && (
            <div className="mb-3">
              <h5 className="text-sm font-medium text-red-800 mb-1">Additional Notes:</h5>
              <p className="text-sm text-red-700 whitespace-pre-wrap">{additionalNotes}</p>
            </div>
          )}
          
          {/* Match Score and Review Date */}
          <div className="flex items-center space-x-4 text-sm text-red-600">
            {matchScore && (
              <span>Match Score: {matchScore}%</span>
            )}
            {reviewedAt && (
              <>
                <span>•</span>
                <span>Reviewed on {new Date(reviewedAt).toLocaleDateString()}</span>
              </>
            )}
          </div>
          
          {/* Helpful Tips */}
          <div className="mt-3 p-3 bg-white border border-red-200 rounded">
            <h6 className="text-sm font-medium text-red-800 mb-1">How to Fix:</h6>
            <ul className="text-xs text-red-700 space-y-1">
              {reasons.includes('blurry_image') && (
                <li>• Ensure good lighting and hold camera steady</li>
              )}
              {reasons.includes('incomplete_document') && (
                <li>• Make sure all corners and text are visible</li>
              )}
              {reasons.includes('expired_document') && (
                <li>• Upload a current, valid document</li>
              )}
              {reasons.includes('damaged_document') && (
                <li>• Use an undamaged, clear copy of the document</li>
              )}
              {reasons.includes('wrong_document_type') && (
                <li>• Upload the correct document type as requested</li>
              )}
              {reasons.includes('information_mismatch') && (
                <li>• Ensure document details match your application</li>
              )}
              {!reasons.length && (
                <li>• Review the feedback above and upload a corrected document</li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RejectionReasonDisplay; 