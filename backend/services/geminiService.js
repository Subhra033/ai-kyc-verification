const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs').promises;
const path = require('path');

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI('AIzaSyDCSzVeCQQLUkHt9nooqPkFQiuuK_AKSAI');

// Document verification prompts for different document types
const VERIFICATION_PROMPTS = {
  pan: `Analyze this PAN card image and extract the following information in JSON format:
{
  "document_type": "PAN",
  "extracted_data": {
    "pan_number": "10-digit PAN number",
    "name": "Full name as printed",
    "father_name": "Father's name",
    "date_of_birth": "Date of birth in DD/MM/YYYY format"
  },
  "quality_assessment": {
    "overall_quality": "excellent/good/fair/poor",
    "readability": "excellent/good/fair/poor",
    "confidence_score": 0-100
  },
  "verification_status": "valid/invalid/unclear",
  "issues": ["List any issues found"]
}

Focus on:
1. PAN number format (10 characters: 5 letters + 4 numbers + 1 letter)
2. Name clarity and completeness
3. Date format consistency
4. Overall document authenticity`,

  aadhar: `Analyze this Aadhaar card image and extract the following information in JSON format:
{
  "document_type": "AADHAAR",
  "extracted_data": {
    "aadhar_number": "12-digit Aadhaar number (masked as XXXX-XXXX-XXXX)",
    "name": "Full name as printed",
    "date_of_birth": "Date of birth in DD/MM/YYYY format",
    "gender": "MALE/FEMALE/OTHER",
    "address": "Complete address"
  },
  "quality_assessment": {
    "overall_quality": "excellent/good/fair/poor",
    "readability": "excellent/good/fair/poor",
    "confidence_score": 0-100
  },
  "verification_status": "valid/invalid/unclear",
  "issues": ["List any issues found"]
}

Focus on:
1. Aadhaar number format (12 digits)
2. Name clarity and completeness
3. Date format consistency
4. Address completeness
5. Overall document authenticity`,

  passport: `Analyze this Passport image and extract the following information in JSON format:
{
  "document_type": "PASSPORT",
  "extracted_data": {
    "passport_number": "Passport number",
    "surname": "Surname",
    "given_names": "Given names",
    "nationality": "Nationality",
    "date_of_birth": "Date of birth in DD/MM/YYYY format",
    "date_of_issue": "Date of issue in DD/MM/YYYY format",
    "date_of_expiry": "Date of expiry in DD/MM/YYYY format"
  },
  "quality_assessment": {
    "overall_quality": "excellent/good/fair/poor",
    "readability": "excellent/good/fair/poor",
    "confidence_score": 0-100
  },
  "verification_status": "valid/invalid/unclear",
  "issues": ["List any issues found"]
}

Focus on:
1. Passport number format
2. Name clarity and completeness
3. Date format consistency
4. Expiry date validity
5. Overall document authenticity`,

  driving_license: `Analyze this Driving License image and extract the following information in JSON format:
{
  "document_type": "DRIVING_LICENSE",
  "extracted_data": {
    "license_number": "License number",
    "name": "Full name as printed",
    "date_of_birth": "Date of birth in DD/MM/YYYY format",
    "date_of_issue": "Date of issue in DD/MM/YYYY format",
    "date_of_expiry": "Date of expiry in DD/MM/YYYY format",
    "vehicle_classes": "Authorized vehicle classes"
  },
  "quality_assessment": {
    "overall_quality": "excellent/good/fair/poor",
    "readability": "excellent/good/fair/poor",
    "confidence_score": 0-100
  },
  "verification_status": "valid/invalid/unclear",
  "issues": ["List any issues found"]
}

Focus on:
1. License number format
2. Name clarity and completeness
3. Date format consistency
4. Expiry date validity
5. Overall document authenticity`
};

// Convert image to base64
const imageToBase64 = async (imagePath) => {
  try {
    const imageBuffer = await fs.readFile(imagePath);
    return imageBuffer.toString('base64');
  } catch (error) {
    console.error('Error converting image to base64:', error);
    throw new Error('Failed to process image');
  }
};

// Analyze document with Gemini AI
const analyzeDocumentWithGemini = async (imagePath, documentType) => {
  try {
    console.log(`Starting Gemini AI analysis for ${documentType} document`);
    
    const model = genAI.getGenerativeModel({ model: "gemini-pro-vision" });
    const prompt = VERIFICATION_PROMPTS[documentType] || VERIFICATION_PROMPTS.pan;
    
    // Convert image to base64
    const imageBase64 = await imageToBase64(imagePath);
    
    // Generate content with Gemini
    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          mimeType: "image/jpeg",
          data: imageBase64
        }
      }
    ]);
    
    const response = await result.response;
    const text = response.text();
    
    console.log('Gemini AI Response:', text);
    
    // Parse JSON response
    let parsedResponse;
    try {
      // Extract JSON from response (handle cases where response includes additional text)
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsedResponse = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found in response');
      }
    } catch (parseError) {
      console.error('Failed to parse Gemini response:', parseError);
      throw new Error('Invalid response format from AI analysis');
    }
    
    return parsedResponse;
    
  } catch (error) {
    console.error('Gemini AI analysis failed:', error);
    throw new Error(`AI analysis failed: ${error.message}`);
  }
};

// Verify document against customer data
const verifyDocumentAgainstCustomer = (geminiData, customerData, documentType) => {
  try {
    const verification = {
      document_type: documentType,
      verification_status: 'pending',
      confidence_score: geminiData.quality_assessment?.confidence_score || 0,
      quality_assessment: geminiData.quality_assessment,
      extracted_data: geminiData.extracted_data,
      verification_results: {},
      rejection_reasons: [],
      acceptance_reasons: []
    };

    // Check if confidence is too low
    if (verification.confidence_score < 70) {
      verification.verification_status = 'in_progress';
      verification.rejection_reasons.push('Document quality is poor. OCR confidence is below 70%. Please upload a clearer image.');
      return verification;
    }

    // Check document authenticity
    if (geminiData.verification_status === 'invalid') {
      verification.verification_status = 'rejected';
      verification.rejection_reasons.push('Document appears to be invalid or fraudulent');
      return verification;
    }

    if (geminiData.verification_status === 'unclear') {
      verification.verification_status = 'in_progress';
      verification.rejection_reasons.push('Document quality is unclear. Please upload a better quality image.');
      return verification;
    }

    // Verify extracted data against customer data
    const extractedData = geminiData.extracted_data;
    let matchScore = 0;
    let totalChecks = 0;

    // Name verification
    if (extractedData.name && customerData.full_name) {
      totalChecks++;
      const nameSimilarity = calculateStringSimilarity(
        extractedData.name.toLowerCase(),
        customerData.full_name.toLowerCase()
      );
      if (nameSimilarity >= 80) {
        verification.verification_results.name = { status: 'matched', similarity: nameSimilarity };
        verification.acceptance_reasons.push('Name matches customer data');
        matchScore++;
      } else {
        verification.verification_results.name = { status: 'mismatch', similarity: nameSimilarity };
        verification.rejection_reasons.push(`Name mismatch: Extracted "${extractedData.name}" vs Customer "${customerData.full_name}"`);
      }
    }

    // Date of birth verification
    if (extractedData.date_of_birth && customerData.date_of_birth) {
      totalChecks++;
      const dobSimilarity = calculateStringSimilarity(
        extractedData.date_of_birth,
        customerData.date_of_birth
      );
      if (dobSimilarity >= 90) {
        verification.verification_results.date_of_birth = { status: 'matched', similarity: dobSimilarity };
        verification.acceptance_reasons.push('Date of birth matches customer data');
        matchScore++;
      } else {
        verification.verification_results.date_of_birth = { status: 'mismatch', similarity: dobSimilarity };
        verification.rejection_reasons.push(`Date of birth mismatch: Extracted "${extractedData.date_of_birth}" vs Customer "${customerData.date_of_birth}"`);
      }
    }

    // Document-specific verifications
    if (documentType === 'pan' && extractedData.pan_number) {
      totalChecks++;
      if (isValidPAN(extractedData.pan_number)) {
        verification.verification_results.pan_number = { status: 'valid_format' };
        verification.acceptance_reasons.push('PAN number format is valid');
        matchScore++;
      } else {
        verification.verification_results.pan_number = { status: 'invalid_format' };
        verification.rejection_reasons.push('PAN number format is invalid');
      }
    }

    if (documentType === 'aadhar' && extractedData.aadhar_number) {
      totalChecks++;
      if (isValidAadhaar(extractedData.aadhar_number)) {
        verification.verification_results.aadhar_number = { status: 'valid_format' };
        verification.acceptance_reasons.push('Aadhaar number format is valid');
        matchScore++;
      } else {
        verification.verification_results.aadhar_number = { status: 'invalid_format' };
        verification.rejection_reasons.push('Aadhaar number format is invalid');
      }
    }

    // Determine final status
    const matchPercentage = totalChecks > 0 ? (matchScore / totalChecks) * 100 : 0;
    
    if (matchPercentage >= 80) {
      verification.verification_status = 'accepted';
      verification.match_percentage = matchPercentage;
    } else if (matchPercentage >= 60) {
      verification.verification_status = 'in_progress';
      verification.match_percentage = matchPercentage;
      verification.rejection_reasons.push('Partial match detected. Manual review required.');
    } else {
      verification.verification_status = 'rejected';
      verification.match_percentage = matchPercentage;
    }

    return verification;

  } catch (error) {
    console.error('Document verification failed:', error);
    return {
      document_type: documentType,
      verification_status: 'error',
      error: error.message,
      rejection_reasons: ['Verification process failed']
    };
  }
};

// Helper function to calculate string similarity
const calculateStringSimilarity = (str1, str2) => {
  if (!str1 || !str2) return 0;
  
  const matrix = [];
  const len1 = str1.length;
  const len2 = str2.length;
  
  // Initialize matrix
  for (let i = 0; i <= len1; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= len2; j++) {
    matrix[0][j] = j;
  }
  
  // Fill matrix
  for (let i = 1; i <= len1; i++) {
    for (let j = 1; j <= len2; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j] + 1,     // deletion
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j - 1] + 1  // substitution
        );
      }
    }
  }
  
  const distance = matrix[len1][len2];
  const maxLength = Math.max(len1, len2);
  return maxLength === 0 ? 100 : ((maxLength - distance) / maxLength) * 100;
};

// Validate PAN number format
const isValidPAN = (pan) => {
  const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
  return panRegex.test(pan);
};

// Validate Aadhaar number format
const isValidAadhaar = (aadhaar) => {
  // Remove spaces and dashes
  const cleanAadhaar = aadhaar.replace(/[\s-]/g, '');
  const aadhaarRegex = /^\d{12}$/;
  return aadhaarRegex.test(cleanAadhaar);
};

module.exports = {
  analyzeDocumentWithGemini,
  verifyDocumentAgainstCustomer
};
