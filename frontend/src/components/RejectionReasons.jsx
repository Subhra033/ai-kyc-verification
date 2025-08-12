import React, { useState } from 'react';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { X, Plus } from 'lucide-react';

const RejectionReasons = ({ onReasonSelect, selectedReasons, customNotes, onCustomNotesChange }) => {
  const [showCustomInput, setShowCustomInput] = useState(false);

  const predefinedReasons = [
    {
      id: 'blurry_image',
      label: 'Blurry or Low Quality Image',
      description: 'Document image is unclear or low resolution',
      category: 'Image Quality'
    },
    {
      id: 'incomplete_document',
      label: 'Incomplete Document',
      description: 'Document is missing required sections or information',
      category: 'Document Completeness'
    },
    {
      id: 'expired_document',
      label: 'Expired Document',
      description: 'Document has passed its validity period',
      category: 'Document Validity'
    },
    {
      id: 'damaged_document',
      label: 'Damaged or Illegible',
      description: 'Document is physically damaged or text is unreadable',
      category: 'Document Condition'
    },
    {
      id: 'wrong_document_type',
      label: 'Wrong Document Type',
      description: 'Uploaded document type does not match requirements',
      category: 'Document Type'
    },
    {
      id: 'duplicate_upload',
      label: 'Duplicate Document',
      description: 'Same document has been uploaded previously',
      category: 'Document Duplication'
    },
    {
      id: 'information_mismatch',
      label: 'Information Mismatch',
      description: 'Document information does not match application details',
      category: 'Data Consistency'
    },
    {
      id: 'forged_document',
      label: 'Suspected Forgery',
      description: 'Document appears to be altered or counterfeit',
      category: 'Document Authenticity'
    },
    {
      id: 'poor_lighting',
      label: 'Poor Lighting/Shadows',
      description: 'Document image has poor lighting or shadows',
      category: 'Image Quality'
    },
    {
      id: 'cut_off_content',
      label: 'Content Cut Off',
      description: 'Important document content is cut off or missing',
      category: 'Image Quality'
    }
  ];

  const handleReasonToggle = (reasonId) => {
    if (selectedReasons.includes(reasonId)) {
      onReasonSelect(selectedReasons.filter(id => id !== reasonId));
    } else {
      onReasonSelect([...selectedReasons, reasonId]);
    }
  };

  const getSelectedReasonsText = () => {
    return selectedReasons
      .map(id => predefinedReasons.find(r => r.id === id)?.label)
      .filter(Boolean)
      .join(', ');
  };

  const groupedReasons = predefinedReasons.reduce((acc, reason) => {
    if (!acc[reason.category]) {
      acc[reason.category] = [];
    }
    acc[reason.category].push(reason);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      <div>
        <Label className="text-sm font-medium text-gray-700 mb-2 block">
          Select Rejection Reasons
        </Label>
        <p className="text-xs text-gray-500 mb-3">
          Choose from predefined reasons or add custom notes
        </p>
      </div>

      {/* Predefined Reasons by Category */}
      <div className="space-y-4">
        {Object.entries(groupedReasons).map(([category, reasons]) => (
          <div key={category} className="space-y-2">
            <h4 className="text-sm font-medium text-gray-600">{category}</h4>
            <div className="flex flex-wrap gap-2">
              {reasons.map((reason) => (
                <Badge
                  key={reason.id}
                  variant={selectedReasons.includes(reason.id) ? "default" : "outline"}
                  className={`cursor-pointer transition-colors ${
                    selectedReasons.includes(reason.id)
                      ? 'bg-red-100 text-red-800 border-red-200 hover:bg-red-200'
                      : 'hover:bg-gray-100'
                  }`}
                  onClick={() => handleReasonToggle(reason.id)}
                  title={reason.description}
                >
                  {reason.label}
                </Badge>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Selected Reasons Summary */}
      {selectedReasons.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h4 className="text-sm font-medium text-red-900 mb-2">Selected Reasons:</h4>
              <p className="text-sm text-red-700">{getSelectedReasonsText()}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onReasonSelect([])}
              className="text-red-600 hover:text-red-800"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Custom Notes */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-medium text-gray-700">
            Additional Notes
          </Label>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowCustomInput(!showCustomInput)}
            className="text-blue-600 hover:text-blue-800"
          >
            <Plus className="h-4 w-4 mr-1" />
            {showCustomInput ? 'Hide' : 'Add Notes'}
          </Button>
        </div>
        
        {showCustomInput && (
          <Textarea
            placeholder="Add any additional notes or specific details about the rejection..."
            value={customNotes}
            onChange={(e) => onCustomNotesChange(e.target.value)}
            className="min-h-[80px]"
            rows={3}
          />
        )}
      </div>

      {/* Final Rejection Message Preview */}
      {(selectedReasons.length > 0 || customNotes) && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
          <h4 className="text-sm font-medium text-gray-900 mb-2">Rejection Message Preview:</h4>
          <div className="text-sm text-gray-700 space-y-1">
            {selectedReasons.length > 0 && (
              <p><strong>Reasons:</strong> {getSelectedReasonsText()}</p>
            )}
            {customNotes && (
              <p><strong>Additional Notes:</strong> {customNotes}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default RejectionReasons; 