const sharp = require('sharp');
const path = require('path');
const fs = require('fs').promises;

// AI Restoration quality levels
const RESTORATION_LEVELS = {
  low: {
    scale: 1.5,
    blur: 0.5,
    sharpen: 1.0,
    denoise: 5
  },
  medium: {
    scale: 2.0,
    blur: 0.3,
    sharpen: 1.5,
    denoise: 10
  },
  high: {
    scale: 3.0,
    blur: 0.1,
    sharpen: 2.0,
    denoise: 15
  }
};

// Simulate AI document restoration
const restoreDocument = async (imagePath, quality = 'medium') => {
  try {
    console.log(`Starting AI restoration with quality: ${quality}`);
    
    const config = RESTORATION_LEVELS[quality];
    const outputPath = imagePath.replace(/\.[^/.]+$/, '_restored.jpg');
    
    // Apply AI restoration techniques
    await sharp(imagePath)
      // Upscale the image
      .resize(Math.round(2000 * config.scale), Math.round(2000 * config.scale), {
        fit: 'inside',
        withoutEnlargement: false
      })
      // Apply noise reduction
      .median(config.denoise)
      // Apply slight blur to reduce noise
      .blur(config.blur)
      // Sharpen the image
      .sharpen({
        sigma: config.sharpen,
        flat: 1,
        jagged: 2
      })
      // Enhance contrast
      .linear(1.1, -0.1)
      // Normalize colors
      .normalize()
      // Save as high-quality JPEG
      .jpeg({ quality: 95, progressive: true })
      .toFile(outputPath);
    
    console.log(`AI restoration completed: ${outputPath}`);
    return outputPath;
    
  } catch (error) {
    console.error('AI restoration failed:', error);
    throw new Error(`AI restoration failed: ${error.message}`);
  }
};

// Calculate similarity between two strings using Levenshtein distance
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

// Calculate match score between OCR data and form data
const calculateMatchScore = (ocrData, formData) => {
  try {
    const scores = {};
    let totalScore = 0;
    let fieldCount = 0;
    
    // Define field mappings
    const fieldMappings = {
      // PAN fields
      'pan_number': ['pan_number', 'pan'],
      'name': ['name', 'full_name', 'given_name'],
      'father_name': ['father_name', 'fathers_name'],
      'date_of_birth': ['date_of_birth', 'dob', 'birth_date'],
      
      // Passport fields
      'passport_number': ['passport_number', 'passport'],
      'surname': ['surname', 'last_name'],
      'given_names': ['given_names', 'first_name'],
      'nationality': ['nationality'],
      'date_of_issue': ['date_of_issue', 'issue_date'],
      'date_of_expiry': ['date_of_expiry', 'expiry_date'],
      
      // Aadhar fields
      'aadhar_number': ['aadhar_number', 'aadhar'],
      'gender': ['gender'],
      'address': ['address', 'permanent_address'],
      
      // Driving License fields
      'license_number': ['license_number', 'dl_number'],
      
      // Common fields
      'phone': ['phone', 'mobile', 'contact'],
      'email': ['email']
    };
    
    // Calculate scores for each field
    for (const [ocrField, formFields] of Object.entries(fieldMappings)) {
      const ocrValue = ocrData[ocrField];
      
      if (ocrValue) {
        let bestScore = 0;
        let matchedField = null;
        
        // Find the best matching form field
        for (const formField of formFields) {
          const formValue = formData[formField];
          if (formValue) {
            const score = calculateStringSimilarity(
              ocrValue.toString().toLowerCase(),
              formValue.toString().toLowerCase()
            );
            
            if (score > bestScore) {
              bestScore = score;
              matchedField = formField;
            }
          }
        }
        
        if (matchedField) {
          scores[ocrField] = {
            score: bestScore,
            matched_field: matchedField,
            ocr_value: ocrValue,
            form_value: formData[matchedField]
          };
          totalScore += bestScore;
          fieldCount++;
        }
      }
    }
    
    // Calculate overall match score
    const overallScore = fieldCount > 0 ? totalScore / fieldCount : 0;
    
    return {
      overall_score: Math.round(overallScore * 100) / 100,
      field_scores: scores,
      matched_fields: fieldCount,
      total_fields: Object.keys(fieldMappings).length
    };
    
  } catch (error) {
    console.error('Match score calculation failed:', error);
    return {
      overall_score: 0,
      field_scores: {},
      matched_fields: 0,
      total_fields: 0,
      error: error.message
    };
  }
};

// Enhanced document analysis
const analyzeDocument = async (imagePath, documentType) => {
  try {
    console.log(`Starting document analysis for: ${documentType}`);
    
    // Get image metadata
    const metadata = await sharp(imagePath).metadata();
    
    // Analyze image quality
    const qualityMetrics = await analyzeImageQuality(imagePath);
    
    // Determine if restoration is needed
    const needsRestoration = qualityMetrics.overall_quality < 70;
    
    return {
      document_type: documentType,
      image_metadata: {
        width: metadata.width,
        height: metadata.height,
        format: metadata.format,
        channels: metadata.channels,
        space: metadata.space
      },
      quality_metrics: qualityMetrics,
      needs_restoration: needsRestoration,
      restoration_recommendation: needsRestoration ? 'high' : 'low'
    };
    
  } catch (error) {
    console.error('Document analysis failed:', error);
    throw new Error(`Document analysis failed: ${error.message}`);
  }
};

// Analyze image quality
const analyzeImageQuality = async (imagePath) => {
  try {
    const image = sharp(imagePath);
    const metadata = await image.metadata();
    
    // Calculate basic quality metrics
    const resolution = metadata.width * metadata.height;
    const aspectRatio = metadata.width / metadata.height;
    
    // Analyze brightness and contrast
    const { data } = await image
      .raw()
      .toBuffer({ resolveWithObject: true });
    
    const pixels = new Uint8Array(data);
    let totalBrightness = 0;
    let minBrightness = 255;
    let maxBrightness = 0;
    
    for (let i = 0; i < pixels.length; i += metadata.channels) {
      const brightness = (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
      totalBrightness += brightness;
      minBrightness = Math.min(minBrightness, brightness);
      maxBrightness = Math.max(maxBrightness, brightness);
    }
    
    const avgBrightness = totalBrightness / (pixels.length / metadata.channels);
    const contrast = maxBrightness - minBrightness;
    
    // Calculate overall quality score
    let qualityScore = 0;
    
    // Resolution score (0-30 points)
    if (resolution >= 2000000) qualityScore += 30;
    else if (resolution >= 1000000) qualityScore += 20;
    else if (resolution >= 500000) qualityScore += 10;
    
    // Brightness score (0-25 points)
    if (avgBrightness >= 100 && avgBrightness <= 200) qualityScore += 25;
    else if (avgBrightness >= 80 && avgBrightness <= 220) qualityScore += 15;
    else if (avgBrightness >= 50 && avgBrightness <= 250) qualityScore += 5;
    
    // Contrast score (0-25 points)
    if (contrast >= 150) qualityScore += 25;
    else if (contrast >= 100) qualityScore += 15;
    else if (contrast >= 50) qualityScore += 5;
    
    // Aspect ratio score (0-20 points)
    if (aspectRatio >= 0.8 && aspectRatio <= 1.2) qualityScore += 20;
    else if (aspectRatio >= 0.5 && aspectRatio <= 2.0) qualityScore += 10;
    
    return {
      overall_quality: qualityScore,
      resolution_score: resolution >= 2000000 ? 30 : resolution >= 1000000 ? 20 : 10,
      brightness_score: avgBrightness >= 100 && avgBrightness <= 200 ? 25 : avgBrightness >= 80 && avgBrightness <= 220 ? 15 : 5,
      contrast_score: contrast >= 150 ? 25 : contrast >= 100 ? 15 : 5,
      aspect_ratio_score: aspectRatio >= 0.8 && aspectRatio <= 1.2 ? 20 : aspectRatio >= 0.5 && aspectRatio <= 2.0 ? 10 : 0,
      metrics: {
        resolution,
        aspect_ratio,
        avg_brightness: Math.round(avgBrightness),
        contrast: Math.round(contrast),
        min_brightness: Math.round(minBrightness),
        max_brightness: Math.round(maxBrightness)
      }
    };
    
  } catch (error) {
    console.error('Image quality analysis failed:', error);
    return {
      overall_quality: 0,
      error: error.message
    };
  }
};

// Batch process multiple documents
const batchProcessDocuments = async (documents) => {
  const results = [];
  
  for (const doc of documents) {
    try {
      const analysis = await analyzeDocument(doc.path, doc.type);
      const restoredPath = analysis.needs_restoration 
        ? await restoreDocument(doc.path, analysis.restoration_recommendation)
        : null;
      
      results.push({
        document_id: doc.id,
        analysis,
        restored_path: restoredPath,
        success: true
      });
    } catch (error) {
      results.push({
        document_id: doc.id,
        error: error.message,
        success: false
      });
    }
  }
  
  return results;
};

module.exports = {
  restoreDocument,
  calculateMatchScore,
  analyzeDocument,
  analyzeImageQuality,
  batchProcessDocuments
}; 