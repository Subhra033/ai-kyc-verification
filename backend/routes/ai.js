const express = require('express');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const { ValidationError } = require('../middleware/errorHandler');
const { restoreDocument, calculateMatchScore, analyzeDocument } = require('../services/aiService');

const router = express.Router();

// Configure multer for AI processing
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/temp');
    try {
      await require('fs').promises.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    const uniqueName = `ai-${uuidv4()}-${Date.now()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ValidationError('Invalid file type. Only JPEG and PNG files are allowed.'), false);
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// Restore document with AI
router.post('/restore', [
  authenticateToken,
  upload.single('document'),
  body('quality').optional().isIn(['low', 'medium', 'high'])
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Invalid input', errors.array());
    }

    if (!req.file) {
      throw new ValidationError('Document file is required');
    }

    const { quality = 'medium' } = req.body;
    
    // Analyze document first
    const analysis = await analyzeDocument(req.file.path, 'general');
    
    // Restore document
    const restoredPath = await restoreDocument(req.file.path, quality);
    
    // Read restored image as base64 for response
    const restoredImageBuffer = await require('fs').promises.readFile(restoredPath);
    const restoredImageBase64 = restoredImageBuffer.toString('base64');
    
    // Clean up files
    try {
      await require('fs').promises.unlink(req.file.path);
      await require('fs').promises.unlink(restoredPath);
    } catch (error) {
      console.error('Failed to delete temp files:', error);
    }

    res.json({
      success: true,
      message: 'Document restored successfully',
      data: {
        analysis: analysis,
        restored_image: `data:image/jpeg;base64,${restoredImageBase64}`,
        quality_used: quality
      }
    });

  } catch (error) {
    // Clean up files on error
    if (req.file) {
      try {
        await require('fs').promises.unlink(req.file.path);
      } catch (unlinkError) {
        console.error('Failed to delete temp file:', unlinkError);
      }
    }
    next(error);
  }
});

// Calculate match score between OCR data and form data
router.post('/match-score', [
  authenticateToken,
  body('ocr_data').isObject(),
  body('form_data').isObject()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Invalid input', errors.array());
    }

    const { ocr_data, form_data } = req.body;
    
    // Calculate match score
    const matchScore = calculateMatchScore(ocr_data, form_data);

    res.json({
      success: true,
      message: 'Match score calculated successfully',
      data: {
        match_score: matchScore
      }
    });

  } catch (error) {
    next(error);
  }
});

// Analyze document quality and get restoration recommendations
router.post('/analyze', [
  authenticateToken,
  upload.single('document')
], async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ValidationError('Document file is required');
    }

    const { document_type = 'general' } = req.body;
    
    // Analyze document
    const analysis = await analyzeDocument(req.file.path, document_type);
    
    // Generate restoration recommendations
    const recommendations = {
      needs_restoration: analysis.needs_restoration,
      recommended_quality: analysis.restoration_recommendation,
      quality_issues: [],
      improvement_suggestions: []
    };
    
    // Add specific recommendations based on quality metrics
    if (analysis.quality_metrics.overall_quality < 50) {
      recommendations.quality_issues.push('Very low image quality');
      recommendations.improvement_suggestions.push('High restoration recommended');
    } else if (analysis.quality_metrics.overall_quality < 70) {
      recommendations.quality_issues.push('Low image quality');
      recommendations.improvement_suggestions.push('Medium restoration recommended');
    }
    
    if (analysis.quality_metrics.metrics.avg_brightness < 80) {
      recommendations.quality_issues.push('Low brightness');
      recommendations.improvement_suggestions.push('Brightness enhancement needed');
    } else if (analysis.quality_metrics.metrics.avg_brightness > 200) {
      recommendations.quality_issues.push('High brightness');
      recommendations.improvement_suggestions.push('Brightness reduction needed');
    }
    
    if (analysis.quality_metrics.metrics.contrast < 100) {
      recommendations.quality_issues.push('Low contrast');
      recommendations.improvement_suggestions.push('Contrast enhancement needed');
    }
    
    // Clean up temporary file
    try {
      await require('fs').promises.unlink(req.file.path);
    } catch (error) {
      console.error('Failed to delete temp file:', error);
    }

    res.json({
      success: true,
      message: 'Document analysis completed',
      data: {
        analysis: analysis,
        recommendations: recommendations
      }
    });

  } catch (error) {
    // Clean up file on error
    if (req.file) {
      try {
        await require('fs').promises.unlink(req.file.path);
      } catch (unlinkError) {
        console.error('Failed to delete temp file:', unlinkError);
      }
    }
    next(error);
  }
});

// Batch AI processing
router.post('/batch-restore', [
  authenticateToken,
  upload.array('documents', 5), // Max 5 documents for AI processing
  body('quality').optional().isIn(['low', 'medium', 'high'])
], async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      throw new ValidationError('At least one document is required');
    }

    const { quality = 'medium' } = req.body;
    const results = [];
    
    for (const file of req.files) {
      try {
        // Analyze document
        const analysis = await analyzeDocument(file.path, 'general');
        
        // Restore document
        const restoredPath = await restoreDocument(file.path, quality);
        
        // Read restored image
        const restoredImageBuffer = await require('fs').promises.readFile(restoredPath);
        const restoredImageBase64 = restoredImageBuffer.toString('base64');
        
        results.push({
          filename: file.originalname,
          success: true,
          analysis: analysis,
          restored_image: `data:image/jpeg;base64,${restoredImageBase64}`,
          quality_used: quality
        });
        
        // Clean up restored file
        await require('fs').promises.unlink(restoredPath);
        
      } catch (error) {
        results.push({
          filename: file.originalname,
          success: false,
          error: error.message
        });
      } finally {
        // Clean up original file
        try {
          await require('fs').promises.unlink(file.path);
        } catch (unlinkError) {
          console.error('Failed to delete temp file:', unlinkError);
        }
      }
    }

    res.json({
      success: true,
      message: 'Batch AI processing completed',
      data: {
        results: results,
        total_processed: req.files.length,
        successful: results.filter(r => r.success).length,
        failed: results.filter(r => !r.success).length,
        quality_used: quality
      }
    });

  } catch (error) {
    // Clean up files on error
    if (req.files) {
      for (const file of req.files) {
        try {
          await require('fs').promises.unlink(file.path);
        } catch (unlinkError) {
          console.error('Failed to delete temp file:', unlinkError);
        }
      }
    }
    next(error);
  }
});

// Get AI processing statistics
router.get('/stats', authenticateToken, async (req, res, next) => {
  try {
    // This would typically come from a database
    // For now, return mock statistics
    const stats = {
      total_documents_processed: 1250,
      average_restoration_time: 2.5, // seconds
      success_rate: 94.5, // percentage
      quality_improvement_average: 35.2, // percentage
      documents_restored_today: 45,
      documents_restored_this_week: 320,
      most_common_issues: [
        'Low brightness',
        'Poor contrast',
        'Blurry text',
        'Noise in image'
      ],
      restoration_quality_distribution: {
        low: 15,
        medium: 60,
        high: 25
      }
    };

    res.json({
      success: true,
      data: {
        statistics: stats
      }
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router; 