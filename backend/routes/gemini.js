const express = require('express');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { body, validationResult } = require('express-validator');
const { getDatabase } = require('../config/database');
const { authenticateToken, requireCustomer, requireVerifier } = require('../middleware/auth');
const { ValidationError } = require('../middleware/errorHandler');
const { analyzeDocumentWithGemini, verifyDocumentAgainstCustomer } = require('../services/geminiService');

const router = express.Router();

// Configure multer for Gemini processing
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
    const uniqueName = `gemini-${uuidv4()}-${Date.now()}${path.extname(file.originalname)}`;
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

// Verify document with Gemini AI
router.post('/verify', [
  authenticateToken,
  requireCustomer,
  upload.single('document'),
  body('document_type').isIn(['pan', 'passport', 'aadhar', 'driving_license'])
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Invalid input', errors.array());
    }

    if (!req.file) {
      throw new ValidationError('Document file is required');
    }

    const { document_type } = req.body;
    const db = getDatabase();

    console.log('Starting Gemini AI verification for document type:', document_type);

    // Get customer data for verification
    const customerData = await new Promise((resolve, reject) => {
      db.get(
        'SELECT full_name, date_of_birth FROM users WHERE id = ?',
        [req.user.id],
        (err, user) => {
          if (err) reject(err);
          else resolve(user);
        }
      );
    });

    if (!customerData) {
      throw new ValidationError('Customer data not found');
    }

    // Analyze document with Gemini AI
    const geminiData = await analyzeDocumentWithGemini(req.file.path, document_type);
    
    // Verify against customer data
    const verification = verifyDocumentAgainstCustomer(geminiData, customerData, document_type);

    // Clean up temporary file
    try {
      await require('fs').promises.unlink(req.file.path);
    } catch (error) {
      console.error('Failed to delete temp file:', error);
    }

    res.json({
      success: true,
      message: 'Document verification completed',
      data: {
        verification: verification,
        customer_data: {
          full_name: customerData.full_name,
          date_of_birth: customerData.date_of_birth
        },
        gemini_analysis: geminiData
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

// Re-verify existing document
router.post('/reverify/:documentId', [
  authenticateToken,
  requireCustomer
], async (req, res, next) => {
  try {
    const { documentId } = req.params;
    const db = getDatabase();

    // Get document
    const document = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM documents WHERE id = ? AND user_id = ?',
        [documentId, req.user.id],
        (err, doc) => {
          if (err) reject(err);
          else resolve(doc);
        }
      );
    });

    if (!document) {
      throw new ValidationError('Document not found');
    }

    // Get customer data
    const customerData = await new Promise((resolve, reject) => {
      db.get(
        'SELECT full_name, date_of_birth FROM users WHERE id = ?',
        [req.user.id],
        (err, user) => {
          if (err) reject(err);
          else resolve(user);
        }
      );
    });

    const documentPath = path.join(__dirname, '../uploads', document.filename);

    // Re-analyze with Gemini AI
    const geminiData = await analyzeDocumentWithGemini(documentPath, document.document_type);
    const verification = verifyDocumentAgainstCustomer(geminiData, customerData, document.document_type);

    // Update document with new verification
    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE documents SET gemini_verification = ?, verification_status = ?, confidence_score = ?, match_percentage = ? WHERE id = ?',
        [JSON.stringify(verification), verification.verification_status, verification.confidence_score, verification.match_percentage, documentId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.json({
      success: true,
      message: 'Document re-verification completed',
      data: {
        verification: verification,
        document_id: documentId
      }
    });

  } catch (error) {
    next(error);
  }
});

// Get verification statistics
router.get('/stats', [
  authenticateToken,
  requireVerifier
], async (req, res, next) => {
  try {
    const db = getDatabase();

    const stats = await new Promise((resolve, reject) => {
      db.get(`
        SELECT 
          COUNT(*) as total_documents,
          SUM(CASE WHEN verification_status = 'accepted' THEN 1 ELSE 0 END) as accepted,
          SUM(CASE WHEN verification_status = 'rejected' THEN 1 ELSE 0 END) as rejected,
          SUM(CASE WHEN verification_status = 'in_progress' THEN 1 ELSE 0 END) as in_progress,
          SUM(CASE WHEN verification_status = 'pending' THEN 1 ELSE 0 END) as pending,
          AVG(confidence_score) as avg_confidence,
          AVG(match_percentage) as avg_match_percentage
        FROM documents
        WHERE verification_status IS NOT NULL
      `, (err, result) => {
        if (err) reject(err);
        else resolve(result);
      });
    });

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
