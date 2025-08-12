const { getDatabase } = require('../config/database');
const { calculateMatchScore } = require('./aiService');

// Auto-rejection rules and thresholds
const AUTO_REJECTION_RULES = {
  // Document quality thresholds
  ocr_confidence_threshold: 60, // Minimum OCR confidence
  image_quality_threshold: 50,  // Minimum image quality score
  
  // Data matching thresholds
  name_match_threshold: 70,      // Name similarity threshold
  date_match_threshold: 90,      // Date matching threshold (exact)
  number_match_threshold: 95,    // Number matching threshold (exact)
  
  // Document-specific rules
  document_rules: {
    pan: {
      required_fields: ['pan_number', 'name', 'date_of_birth'],
      pan_format: /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/,
      name_min_length: 3
    },
    passport: {
      required_fields: ['passport_number', 'surname', 'given_names', 'date_of_birth'],
      passport_format: /^[A-Z0-9]{6,9}$/,
      name_min_length: 2
    },
    aadhar: {
      required_fields: ['aadhar_number', 'name', 'date_of_birth'],
      aadhar_format: /^[0-9]{12}$/,
      name_min_length: 3
    },
    driving_license: {
      required_fields: ['license_number', 'name', 'date_of_birth'],
      license_format: /^[A-Z]{2}[0-9]{13}$/,
      name_min_length: 3
    }
  }
};

// Enhanced string similarity calculation
const calculateStringSimilarity = (str1, str2) => {
  if (!str1 || !str2) return 0;
  
  const s1 = str1.toLowerCase().replace(/[^a-z0-9]/g, '');
  const s2 = str2.toLowerCase().replace(/[^a-z0-9]/g, '');
  
  if (s1 === s2) return 1;
  if (s1.length === 0 || s2.length === 0) return 0;
  
  // Levenshtein distance
  const matrix = [];
  for (let i = 0; i <= s2.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= s1.length; j++) {
    matrix[0][j] = j;
  }
  for (let i = 1; i <= s2.length; i++) {
    for (let j = 1; j <= s1.length; j++) {
      if (s2.charAt(i - 1) === s1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  const distance = matrix[s2.length][s1.length];
  const maxLength = Math.max(s1.length, s2.length);
  return 1 - (distance / maxLength);
};

// Validate document format
const validateDocumentFormat = (documentType, fieldName, value) => {
  if (!value) return { valid: false, reason: `${fieldName} is missing` };
  
  const rules = AUTO_REJECTION_RULES.document_rules[documentType];
  if (!rules) return { valid: true }; // No specific rules for this document type
  
  // Check format patterns
  if (fieldName === 'pan_number' && rules.pan_format) {
    if (!rules.pan_format.test(value)) {
      return { valid: false, reason: 'Invalid PAN format' };
    }
  }
  
  if (fieldName === 'passport_number' && rules.passport_format) {
    if (!rules.passport_format.test(value)) {
      return { valid: false, reason: 'Invalid passport format' };
    }
  }
  
  if (fieldName === 'aadhar_number' && rules.aadhar_format) {
    if (!rules.aadhar_format.test(value)) {
      return { valid: false, reason: 'Invalid Aadhar format' };
    }
  }
  
  if (fieldName === 'license_number' && rules.license_format) {
    if (!rules.license_format.test(value)) {
      return { valid: false, reason: 'Invalid driving license format' };
    }
  }
  
  // Check minimum length for names
  if (fieldName.includes('name') && rules.name_min_length) {
    if (value.length < rules.name_min_length) {
      return { valid: false, reason: `${fieldName} is too short` };
    }
  }
  
  return { valid: true };
};

// Validate date format and consistency
const validateDate = (dateStr) => {
  if (!dateStr) return { valid: false, reason: 'Date is missing' };
  
  // Check if it's a valid date format
  const dateRegex = /^(\d{2})[\/\-](\d{2})[\/\-](\d{4})$/;
  const match = dateStr.match(dateRegex);
  
  if (!match) {
    return { valid: false, reason: 'Invalid date format' };
  }
  
  const [, day, month, year] = match;
  const date = new Date(year, month - 1, day);
  
  // Check if it's a valid date
  if (date.getFullYear() != year || date.getMonth() != month - 1 || date.getDate() != day) {
    return { valid: false, reason: 'Invalid date' };
  }
  
  // Check if date is not in the future
  if (date > new Date()) {
    return { valid: false, reason: 'Date cannot be in the future' };
  }
  
  return { valid: true, date: date };
};

// Compare dates for matching
const compareDates = (date1, date2) => {
  if (!date1 || !date2) return 0;
  
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  
  if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return 0;
  
  return d1.getTime() === d2.getTime() ? 1 : 0;
};

// Enhanced auto-rejection analysis
const analyzeDocumentForAutoRejection = async (documentId) => {
  try {
    const db = getDatabase();
    
    // Get document with OCR data
    const document = await new Promise((resolve, reject) => {
      db.get(
        `SELECT d.*, u.email, u.full_name as user_name 
         FROM documents d 
         JOIN users u ON d.user_id = u.id 
         WHERE d.id = ?`,
        [documentId],
        (err, doc) => {
          if (err) reject(err);
          else resolve(doc);
        }
      );
    });
    
    if (!document) {
      throw new Error('Document not found');
    }
    
    // Get KYC application data
    const kycApplication = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM kyc_applications WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
        [document.user_id],
        (err, kyc) => {
          if (err) reject(err);
          else resolve(kyc);
        }
      );
    });
    
    if (!kycApplication) {
      return {
        should_auto_reject: false,
        reason: 'No KYC application found for comparison',
        confidence: 0
      };
    }
    
    const ocrData = document.ocr_data ? JSON.parse(document.ocr_data) : null;
    const personalInfo = kycApplication.personal_info ? JSON.parse(kycApplication.personal_info) : null;
    
    if (!ocrData) {
      return {
        should_auto_reject: true,
        reason: 'No OCR data available for analysis',
        confidence: 100
      };
    }
    
    // Initialize analysis result
    const analysis = {
      should_auto_reject: false,
      reasons: [],
      confidence: 0,
      field_analysis: {},
      overall_score: 0
    };
    
         // Check OCR confidence
     if (ocrData.confidence < AUTO_REJECTION_RULES.ocr_confidence_threshold) {
       analysis.reasons.push(`Low OCR confidence: ${ocrData.confidence}% (threshold: ${AUTO_REJECTION_RULES.ocr_confidence_threshold}%)`);
       analysis.should_auto_reject = true;
     }
    
    // Get document-specific rules
    const docRules = AUTO_REJECTION_RULES.document_rules[document.document_type] || {};
    
    // Analyze each required field
    if (docRules.required_fields && personalInfo) {
      let validFields = 0;
      let totalFields = docRules.required_fields.length;
      
      for (const field of docRules.required_fields) {
        const ocrValue = ocrData[field];
        const formValue = personalInfo[field] || personalInfo[field.replace('_', '')];
        
        const fieldAnalysis = {
          ocr_value: ocrValue,
          form_value: formValue,
          valid: false,
          reason: '',
          similarity: 0
        };
        
        // Validate field format
        const formatValidation = validateDocumentFormat(document.document_type, field, ocrValue);
        if (!formatValidation.valid) {
          fieldAnalysis.reason = formatValidation.reason;
          analysis.reasons.push(`${field}: ${formatValidation.reason}`);
        } else {
          fieldAnalysis.valid = true;
          validFields++;
          
          // Calculate similarity if form value exists
          if (formValue) {
            if (field.includes('date')) {
              // Date comparison
              const dateValidation = validateDate(ocrValue);
              if (dateValidation.valid) {
                fieldAnalysis.similarity = compareDates(ocrValue, formValue);
              } else {
                fieldAnalysis.reason = dateValidation.reason;
                analysis.reasons.push(`${field}: ${dateValidation.reason}`);
              }
            } else if (field.includes('number')) {
              // Exact number matching
              fieldAnalysis.similarity = ocrValue === formValue ? 1 : 0;
            } else {
              // String similarity for names and other text
              fieldAnalysis.similarity = calculateStringSimilarity(ocrValue, formValue);
            }
          }
        }
        
        analysis.field_analysis[field] = fieldAnalysis;
      }
      
      // Calculate overall score
      analysis.overall_score = validFields / totalFields;
      
      // Check if overall score is too low
      if (analysis.overall_score < 0.7) {
        analysis.should_auto_reject = true;
        analysis.reasons.push(`Low overall field validity: ${Math.round(analysis.overall_score * 100)}%`);
      }
    }
    
    // Calculate confidence based on number of reasons
    analysis.confidence = Math.min(100, analysis.reasons.length * 20);
    
    // Final decision
    if (analysis.should_auto_reject) {
      analysis.reason = analysis.reasons.join('; ');
    }
    
    return analysis;
    
  } catch (error) {
    console.error('Auto-rejection analysis failed:', error);
    return {
      should_auto_reject: false,
      reason: `Analysis failed: ${error.message}`,
      confidence: 0
    };
  }
};

// Auto-reject document based on analysis
const autoRejectDocument = async (documentId, verifierId, analysis) => {
  try {
    const db = getDatabase();
    
    const rejectionNotes = `AUTO-REJECTED: ${analysis.reason}`;
    
    // Update document status
    await new Promise((resolve, reject) => {
      db.run(
        `UPDATE documents 
         SET status = 'rejected', 
             verifier_id = ?, 
             verification_notes = ?, 
             match_score = ?, 
             auto_rejected = 1,
             updated_at = CURRENT_TIMESTAMP 
         WHERE id = ?`,
        [verifierId, rejectionNotes, analysis.overall_score * 100, documentId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
    
    // Log audit
    try {
      await new Promise((resolve, reject) => {
        db.run(
          'INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details) VALUES (?, ?, ?, ?, ?)',
          [verifierId, 'document_auto_reject', 'document', documentId, rejectionNotes],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    } catch (auditError) {
      console.error('Failed to log audit:', auditError);
    }
    
    return {
      success: true,
      document_id: documentId,
      status: 'rejected',
      reason: analysis.reason,
      confidence: analysis.confidence
    };
    
  } catch (error) {
    console.error('Auto-rejection failed:', error);
    throw error;
  }
};

// Batch auto-rejection for multiple documents
const batchAutoRejectDocuments = async (documentIds, verifierId) => {
  const results = [];
  
  for (const documentId of documentIds) {
    try {
      const analysis = await analyzeDocumentForAutoRejection(documentId);
      
      if (analysis.should_auto_reject) {
        const result = await autoRejectDocument(documentId, verifierId, analysis);
        results.push({
          document_id: documentId,
          success: true,
          auto_rejected: true,
          reason: analysis.reason,
          confidence: analysis.confidence
        });
      } else {
        results.push({
          document_id: documentId,
          success: true,
          auto_rejected: false,
          reason: 'Document passed auto-rejection checks'
        });
      }
    } catch (error) {
      results.push({
        document_id: documentId,
        success: false,
        error: error.message
      });
    }
  }
  
  return results;
};

module.exports = {
  analyzeDocumentForAutoRejection,
  autoRejectDocument,
  batchAutoRejectDocuments,
  AUTO_REJECTION_RULES
}; 