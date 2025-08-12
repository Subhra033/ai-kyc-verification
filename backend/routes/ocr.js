const express = require('express');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { authenticateToken } = require('../middleware/auth');
const { ValidationError } = require('../middleware/errorHandler');
const { extractOCRData, extractMultipleDocumentData } = require('../services/ocrService');
const { analyzeDocument } = require('../services/aiService');

const router = express.Router();

// Configure multer for OCR processing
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
    const uniqueName = `ocr-${uuidv4()}-${Date.now()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ValidationError('Invalid file type. Only JPEG, PNG, and PDF files are allowed.'), false);
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// Extract OCR data from uploaded document
router.post('/extract', [
  authenticateToken,
  upload.single('document')
], async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ValidationError('Document file is required');
    }

    const { document_type = 'general' } = req.body;
    
    // Extract OCR data
    const ocrData = await extractOCRData(req.file.path, document_type);
    
    // Analyze document quality
    const analysis = await analyzeDocument(req.file.path, document_type);
    
    // Clean up temporary file
    try {
      await require('fs').promises.unlink(req.file.path);
    } catch (error) {
      console.error('Failed to delete temp file:', error);
    }

    res.json({
      success: true,
      message: 'OCR extraction completed',
      data: {
        ocr_data: ocrData,
        analysis: analysis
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

// Extract data from multiple document types
router.post('/extract-multiple', [
  authenticateToken,
  upload.single('document')
], async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ValidationError('Document file is required');
    }

    // Extract data for all document types
    const results = await extractMultipleDocumentData(req.file.path);
    
    // Clean up temporary file
    try {
      await require('fs').promises.unlink(req.file.path);
    } catch (error) {
      console.error('Failed to delete temp file:', error);
    }

    res.json({
      success: true,
      message: 'Multiple OCR extraction completed',
      data: {
        results: results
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

// Analyze document quality without OCR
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
        analysis: analysis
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

// Batch OCR processing
router.post('/batch', [
  authenticateToken,
  upload.array('documents', 10) // Max 10 documents
], async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      throw new ValidationError('At least one document is required');
    }

    const results = [];
    
    for (const file of req.files) {
      try {
        const ocrData = await extractOCRData(file.path, 'general');
        const analysis = await analyzeDocument(file.path, 'general');
        
        results.push({
          filename: file.originalname,
          success: true,
          ocr_data: ocrData,
          analysis: analysis
        });
      } catch (error) {
        results.push({
          filename: file.originalname,
          success: false,
          error: error.message
        });
      } finally {
        // Clean up file
        try {
          await require('fs').promises.unlink(file.path);
        } catch (unlinkError) {
          console.error('Failed to delete temp file:', unlinkError);
        }
      }
    }

    res.json({
      success: true,
      message: 'Batch OCR processing completed',
      data: {
        results: results,
        total_processed: req.files.length,
        successful: results.filter(r => r.success).length,
        failed: results.filter(r => !r.success).length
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

module.exports = router; 