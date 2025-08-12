const express = require('express');







const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const { v4: uuidv4 } = require('uuid');
const { body, validationResult } = require('express-validator');
const { getDatabase } = require('../config/database');
const { authenticateToken, requireCustomer, requireVerifier } = require('../middleware/auth');
const { ValidationError, NotFoundError } = require('../middleware/errorHandler');
const { extractOCRData } = require('../services/ocrService');
const { restoreDocument } = require('../services/aiService');
const { analyzeDocumentWithGemini, verifyDocumentAgainstCustomer } = require('../services/geminiService');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${Date.now()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
  const maxSize = 10 * 1024 * 1024; // 10MB
  
  // Check file type
  if (!allowedTypes.includes(file.mimetype)) {
    return cb(new ValidationError('Invalid file type. Only JPEG, PNG, and PDF files are allowed.'), false);
  }
  
  // Check file size (additional check beyond multer limits)
  if (file.size && file.size > maxSize) {
    return cb(new ValidationError('File size exceeds 10MB limit.'), false);
  }
  
  // Check for potentially malicious file extensions
  const dangerousExtensions = ['.exe', '.bat', '.cmd', '.com', '.pif', '.scr', '.vbs', '.js'];
  const fileExtension = path.extname(file.originalname).toLowerCase();
  if (dangerousExtensions.includes(fileExtension)) {
    return cb(new ValidationError('File type not allowed for security reasons.'), false);
  }
  
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 1
  }
});

// Upload document
router.post('/upload', [
  authenticateToken,
  requireCustomer,
  upload.single('document'),
  body('document_type').isIn(['pan', 'passport', 'aadhar', 'driving_license']),
  body('description').optional().isLength({ max: 500 })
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

    // Save document record
    const result = await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO documents (user_id, document_type, original_filename, filename, file_size, mime_type) VALUES (?, ?, ?, ?, ?, ?)',
        [req.user.id, document_type, req.file.originalname, req.file.filename, req.file.size, req.file.mimetype],
        function(err) {
          if (err) reject(err);
          else resolve(this);
        }
      );
    });

    const documentId = result.lastID;

    // Extract OCR data
    let ocrData = null;
    try {
      ocrData = await extractOCRData(req.file.path, document_type);
    } catch (ocrError) {
      console.error('OCR extraction failed:', ocrError);
    }

    // Gemini AI verification
    let geminiVerification = null;
    try {
      console.log('Starting Gemini AI verification...');
      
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

      // Analyze document with Gemini AI
      const geminiData = await analyzeDocumentWithGemini(req.file.path, document_type);
      
      // Verify against customer data
      geminiVerification = verifyDocumentAgainstCustomer(geminiData, customerData, document_type);
      
      console.log('Gemini verification completed:', geminiVerification.verification_status);
      
    } catch (geminiError) {
      console.error('Gemini AI verification failed:', geminiError);
      geminiVerification = {
        verification_status: 'error',
        error: geminiError.message,
        rejection_reasons: ['AI verification failed']
      };
    }

    // Update document with OCR data and Gemini verification
    const documentData = {
      ocr_data: ocrData,
      gemini_verification: geminiVerification,
      verification_status: geminiVerification?.verification_status || 'pending'
    };

    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE documents SET ocr_data = ?, gemini_verification = ?, verification_status = ? WHERE id = ?',
        [JSON.stringify(ocrData), JSON.stringify(geminiVerification), documentData.verification_status, documentId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    // Update KYC application with new document ID
    try {
      const kycApplication = await new Promise((resolve, reject) => {
        db.get(
          'SELECT * FROM kyc_applications WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
          [req.user.id],
          (err, app) => {
            if (err) reject(err);
            else resolve(app);
          }
        );
      });

      if (kycApplication) {
        const currentDocumentIds = JSON.parse(kycApplication.document_ids || '[]');
        if (!currentDocumentIds.includes(documentId)) {
          currentDocumentIds.push(documentId);
          await new Promise((resolve, reject) => {
            db.run(
              'UPDATE kyc_applications SET document_ids = ? WHERE id = ?',
              [JSON.stringify(currentDocumentIds), kycApplication.id],
              (err) => {
                if (err) reject(err);
                else resolve();
              }
            );
          });
        }
      }
    } catch (kycError) {
      console.error('Failed to update KYC application with document ID:', kycError);
      // Don't fail the upload if KYC update fails
    }

    // Get created document
    const document = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM documents WHERE id = ?',
        [documentId],
        (err, doc) => {
          if (err) reject(err);
          else resolve(doc);
        }
      );
    });

    res.status(201).json({
      success: true,
      message: 'Document uploaded successfully',
      data: {
        document: {
          ...document,
          ocr_data: ocrData,
          gemini_verification: geminiVerification
        },
        verification: {
          status: geminiVerification?.verification_status || 'pending',
          confidence_score: geminiVerification?.confidence_score || 0,
          rejection_reasons: geminiVerification?.rejection_reasons || [],
          acceptance_reasons: geminiVerification?.acceptance_reasons || [],
          match_percentage: geminiVerification?.match_percentage || 0
        }
      }
    });

  } catch (error) {
    // Clean up uploaded file if error occurs
    if (req.file) {
      try {
        await fs.unlink(req.file.path);
      } catch (unlinkError) {
        console.error('Failed to delete uploaded file:', unlinkError);
      }
    }
    next(error);
  }
});

// Get user's documents
router.get('/my-documents', authenticateToken, async (req, res, next) => {
  try {
    const db = getDatabase();
    
    const documents = await new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM documents WHERE user_id = ? ORDER BY created_at DESC',
        [req.user.id],
        (err, docs) => {
          if (err) reject(err);
          else resolve(docs);
        }
      );
    });

    res.json({
      success: true,
      data: { documents }
    });

  } catch (error) {
    next(error);
  }
});

// Get document by ID
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = getDatabase();
    
    const document = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM documents WHERE id = ?',
        [id],
        (err, doc) => {
          if (err) reject(err);
          else resolve(doc);
        }
      );
    });

    if (!document) {
      throw new NotFoundError('Document not found');
    }

    // Check if user has access to this document
    if (req.user.role !== 'verifier' && req.user.role !== 'admin' && document.user_id !== req.user.id) {
      throw new NotFoundError('Document not found');
    }

    res.json({
      success: true,
      data: { document }
    });

  } catch (error) {
    next(error);
  }
});

// Serve document file for viewing
router.get('/:id/view', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = getDatabase();
    
    const document = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM documents WHERE id = ?',
        [id],
        (err, doc) => {
          if (err) reject(err);
          else resolve(doc);
        }
      );
    });

    if (!document) {
      throw new NotFoundError('Document not found');
    }

    // Check if user has access to this document
    if (req.user.role !== 'verifier' && req.user.role !== 'admin' && document.user_id !== req.user.id) {
      throw new NotFoundError('Document not found');
    }

    // Get document file path
    const filePath = document.mime_type?.startsWith('image/')
      ? path.join(__dirname, '../uploads', document.filename)
      : path.join(__dirname, '../uploads', document.filename);

    // Check if file exists
    try {
      await fs.access(filePath);
    } catch (error) {
      throw new NotFoundError('Document file not found');
    }

    // Set appropriate content type based on file extension
    const ext = path.extname(filePath).toLowerCase();
    let contentType = 'application/octet-stream';
    
    switch (ext) {
      case '.jpg':
      case '.jpeg':
        contentType = 'image/jpeg';
        break;
      case '.png':
        contentType = 'image/png';
        break;
      case '.pdf':
        contentType = 'application/pdf';
        break;
      default:
        contentType = 'application/octet-stream';
    }

    // Set headers for file viewing
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `inline; filename="${document.original_filename}"`);
    
    // Stream the file
    const fileStream = require('fs').createReadStream(filePath);
    fileStream.pipe(res);

  } catch (error) {
    next(error);
  }
});

// Download document file
router.get('/:id/download', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = getDatabase();
    
    const document = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM documents WHERE id = ?',
        [id],
        (err, doc) => {
          if (err) reject(err);
          else resolve(doc);
        }
      );
    });

    if (!document) {
      throw new NotFoundError('Document not found');
    }

    // Check if user has access to this document
    if (req.user.role !== 'verifier' && req.user.role !== 'admin' && document.user_id !== req.user.id) {
      throw new NotFoundError('Document not found');
    }

    // Get document file path
    const filePath = document.mime_type?.startsWith('image/')
      ? path.join(__dirname, '../uploads', document.filename)
      : path.join(__dirname, '../uploads', document.filename);

    // Check if file exists
    try {
      await fs.access(filePath);
    } catch (error) {
      throw new NotFoundError('Document file not found');
    }

    // Set appropriate content type based on file extension
    const ext = path.extname(filePath).toLowerCase();
    let contentType = 'application/octet-stream';
    
    switch (ext) {
      case '.jpg':
      case '.jpeg':
        contentType = 'image/jpeg';
        break;
      case '.png':
        contentType = 'image/png';
        break;
      case '.pdf':
        contentType = 'application/pdf';
        break;
      default:
        contentType = 'application/octet-stream';
    }

    // Set headers for file download
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${document.original_filename}"`);
    
    // Stream the file
    const fileStream = require('fs').createReadStream(filePath);
    fileStream.pipe(res);

  } catch (error) {
    next(error);
  }
});

// Restore document with AI
router.post('/:id/restore', [
  authenticateToken,
  requireCustomer,
  body('restore_quality').optional().isIn(['low', 'medium', 'high'])
], async (req, res, next) => {
  try {
    const { id } = req.params;
    const { restore_quality = 'medium' } = req.body;
    const db = getDatabase();

    // Get document
    const document = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM documents WHERE id = ? AND user_id = ?',
        [id, req.user.id],
        (err, doc) => {
          if (err) reject(err);
          else resolve(doc);
        }
      );
    });

    if (!document) {
      throw new NotFoundError('Document not found');
    }

    // Restore document with AI
    const originalPath = path.join(__dirname, '../uploads', document.filename);
    const restoredPath = await restoreDocument(originalPath, restore_quality);

    // Save restored document
    const restoredFilename = `restored-${document.filename}`;
    const finalRestoredPath = path.join(__dirname, '../uploads', restoredFilename);
    await fs.copyFile(restoredPath, finalRestoredPath);
    await fs.unlink(restoredPath); // Clean up temp file

    // Update document record
    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE documents SET restored_path = ? WHERE id = ?',
        [restoredFilename, id],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.json({
      success: true,
      message: 'Document restored successfully',
      data: {
        restored_path: restoredFilename
      }
    });

  } catch (error) {
    next(error);
  }
});

// Delete document
router.delete('/:id', [authenticateToken, requireCustomer], async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = getDatabase();

    // Get document
    const document = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM documents WHERE id = ? AND user_id = ?',
        [id, req.user.id],
        (err, doc) => {
          if (err) reject(err);
          else resolve(doc);
        }
      );
    });

    if (!document) {
      throw new NotFoundError('Document not found');
    }

    // Delete files
    try {
      await fs.unlink(path.join(__dirname, '../uploads', document.filename));
      if (document.restored_path) {
        await fs.unlink(path.join(__dirname, '../uploads', document.restored_path));
      }
    } catch (fileError) {
      console.error('Failed to delete files:', fileError);
    }

    // Delete from database
    await new Promise((resolve, reject) => {
      db.run(
        'DELETE FROM documents WHERE id = ?',
        [id],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    // Remove document ID from KYC application
    try {
      const kycApplication = await new Promise((resolve, reject) => {
        db.get(
          'SELECT * FROM kyc_applications WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
          [req.user.id],
          (err, app) => {
            if (err) reject(err);
            else resolve(app);
          }
        );
      });

      if (kycApplication) {
        const currentDocumentIds = JSON.parse(kycApplication.document_ids || '[]');
        const updatedDocumentIds = currentDocumentIds.filter(docId => docId !== parseInt(id));
        
        await new Promise((resolve, reject) => {
          db.run(
            'UPDATE kyc_applications SET document_ids = ? WHERE id = ?',
            [JSON.stringify(updatedDocumentIds), kycApplication.id],
            (err) => {
              if (err) reject(err);
              else resolve();
            }
          );
        });
      }
    } catch (kycError) {
      console.error('Failed to update KYC application after document deletion:', kycError);
      // Don't fail the deletion if KYC update fails
    }

    res.json({
      success: true,
      message: 'Document deleted successfully'
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router; 