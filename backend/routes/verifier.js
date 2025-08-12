const express = require('express');
const { body, validationResult } = require('express-validator');
const { getDatabase } = require('../config/database');
const { authenticateToken, requireVerifier } = require('../middleware/auth');
const { ValidationError, NotFoundError } = require('../middleware/errorHandler');
const { calculateMatchScore } = require('../services/aiService');
const { 
  analyzeDocumentForAutoRejection, 
  autoRejectDocument, 
  batchAutoRejectDocuments 
} = require('../services/autoRejectionService');

const router = express.Router();

// Get all pending documents for verification
router.get('/pending-documents', [authenticateToken, requireVerifier], async (req, res, next) => {
  try {
    const db = getDatabase();
    const { page = 1, limit = 10, document_type, status } = req.query;
    const offset = (page - 1) * limit;
    
    let query = `
      SELECT d.*, u.full_name as customer_name, u.email as customer_email
      FROM documents d
      JOIN users u ON d.user_id = u.id
      WHERE d.status = 'pending'
    `;
    const params = [];
    
    if (document_type) {
      query += ' AND d.document_type = ?';
      params.push(document_type);
    }
    
    query += ' ORDER BY d.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);
    
    const documents = await new Promise((resolve, reject) => {
      db.all(query, params, (err, docs) => {
        if (err) reject(err);
        else resolve(docs);
      });
    });
    
    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM documents WHERE status = "pending"';
    const countParams = [];
    
    if (document_type) {
      countQuery += ' AND document_type = ?';
      countParams.push(document_type);
    }
    
    const totalResult = await new Promise((resolve, reject) => {
      db.get(countQuery, countParams, (err, result) => {
        if (err) reject(err);
        else resolve(result);
      });
    });
    
    res.json({
      success: true,
      data: {
        documents: documents.map(doc => ({
          ...doc,
          ocr_data: doc.ocr_data ? JSON.parse(doc.ocr_data) : null
        })),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: totalResult.total,
          total_pages: Math.ceil(totalResult.total / limit)
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

// Get document details for verification
router.get('/documents/:id', [authenticateToken, requireVerifier], async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = getDatabase();
    
    const document = await new Promise((resolve, reject) => {
      db.get(
        `SELECT d.*, u.full_name as customer_name, u.email as customer_email, u.phone as customer_phone
         FROM documents d
         JOIN users u ON d.user_id = u.id
         WHERE d.id = ?`,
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

    // Parse OCR data
    const ocrData = document.ocr_data ? JSON.parse(document.ocr_data) : null;

    res.json({
      success: true,
      data: {
        document: {
          ...document,
          ocr_data: ocrData
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

// Verify document (approve/reject)
router.post('/documents/:id/verify', [
  authenticateToken,
  requireVerifier,
  body('action').isIn(['approve', 'reject']),
  body('notes').optional().isLength({ max: 1000 }),
  body('match_score_threshold').optional().isFloat({ min: 0, max: 100 }),
  body('enable_auto_rejection').optional().isBoolean()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Invalid input', errors.array());
    }

    const { id } = req.params;
    const { action, notes, match_score_threshold = 70, enable_auto_rejection = true } = req.body;
    const db = getDatabase();

    // Get document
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

    if (document.status !== 'pending') {
      throw new ValidationError('Document has already been verified');
    }

    // Perform auto-rejection analysis if enabled
    let autoRejectionAnalysis = null;
    if (enable_auto_rejection) {
      autoRejectionAnalysis = await analyzeDocumentForAutoRejection(id);
      
      // Auto-reject if analysis suggests it
      if (autoRejectionAnalysis.should_auto_reject) {
        const autoRejectResult = await autoRejectDocument(id, req.user.id, autoRejectionAnalysis);
        
        res.json({
          success: true,
          message: 'Document auto-rejected based on analysis',
          data: {
            document_id: id,
            status: 'rejected',
            auto_rejected: true,
            analysis: autoRejectionAnalysis,
            reason: autoRejectionAnalysis.reason,
            confidence: autoRejectionAnalysis.confidence
          }
        });
        return;
      }
    }

    // Calculate match score if OCR data exists
    let matchScore = null;
    if (document.ocr_data) {
      const ocrData = JSON.parse(document.ocr_data);
      // For now, we'll use a simple scoring based on OCR confidence
      matchScore = ocrData.confidence || 0;
    }

    // Determine verification status based on action and match score
    let verificationStatus = action === 'approve' ? 'approved' : 'rejected';
    
    // Auto-reject if match score is below threshold for approval
    if (action === 'approve' && matchScore && matchScore < match_score_threshold) {
      verificationStatus = 'rejected';
      notes = notes ? `${notes} (Auto-rejected: Match score ${matchScore}% below threshold ${match_score_threshold}%)` : 
                     `Auto-rejected: Match score ${matchScore}% below threshold ${match_score_threshold}%`;
    }

    // Update document
    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE documents SET status = ?, verifier_id = ?, verification_notes = ?, match_score = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [verificationStatus, req.user.id, notes, matchScore, id],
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
          [req.user.id, `document_${action}`, 'document', id, notes],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    } catch (auditError) {
      console.error('Failed to log audit:', auditError);
    }

    res.json({
      success: true,
      message: `Document ${action}d successfully`,
      data: {
        document_id: id,
        status: verificationStatus,
        match_score: matchScore,
        verifier_id: req.user.id,
        notes: notes,
        auto_rejection_analysis: autoRejectionAnalysis
      }
    });

  } catch (error) {
    next(error);
  }
});

// Analyze document for auto-rejection (without taking action)
router.post('/documents/:id/analyze-auto-rejection', [
  authenticateToken,
  requireVerifier
], async (req, res, next) => {
  try {
    const { id } = req.params;
    console.log('Auto-rejection analysis requested for document:', id);
    
    const analysis = await analyzeDocumentForAutoRejection(id);
    console.log('Analysis result:', analysis);
    
    res.json({
      success: true,
      message: 'Auto-rejection analysis completed',
      data: {
        document_id: id,
        analysis: analysis
      }
    });

  } catch (error) {
    console.error('Auto-rejection analysis error:', error);
    next(error);
  }
});

// Batch auto-reject documents
router.post('/batch-auto-reject', [
  authenticateToken,
  requireVerifier,
  body('document_ids').isArray().withMessage('Document IDs array is required'),
  body('document_ids.*').isInt().withMessage('Each document ID must be an integer')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Invalid input', errors.array());
    }

    const { document_ids } = req.body;
    
    const results = await batchAutoRejectDocuments(document_ids, req.user.id);
    
    res.json({
      success: true,
      message: 'Batch auto-rejection completed',
      data: {
        results: results,
        total_processed: document_ids.length,
        auto_rejected: results.filter(r => r.auto_rejected).length,
        passed: results.filter(r => !r.auto_rejected).length
      }
    });

  } catch (error) {
    next(error);
  }
});

// Get verification dashboard statistics
router.get('/dashboard', [authenticateToken, requireVerifier], async (req, res, next) => {
  try {
    const db = getDatabase();
    
    // Get various statistics
    const stats = await new Promise((resolve, reject) => {
      db.get(
        `SELECT 
          COUNT(*) as total_documents,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_documents,
          SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved_documents,
          SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected_documents,
          AVG(CASE WHEN match_score IS NOT NULL THEN match_score ELSE 0 END) as avg_match_score
        FROM documents`,
        (err, result) => {
          if (err) reject(err);
          else resolve(result);
        }
      );
    });

    // Get documents by type
    const documentsByType = await new Promise((resolve, reject) => {
      db.all(
        `SELECT 
          document_type,
          COUNT(*) as count,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
          SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved,
          SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected
        FROM documents 
        GROUP BY document_type`,
        (err, results) => {
          if (err) reject(err);
          else resolve(results);
        }
      );
    });

    // Get recent verifications
    const recentVerifications = await new Promise((resolve, reject) => {
      db.all(
        `SELECT 
          d.id, d.document_type, d.status, d.match_score, d.verification_notes, d.updated_at,
          u.full_name as customer_name,
          v.full_name as verifier_name
        FROM documents d
        JOIN users u ON d.user_id = u.id
        LEFT JOIN users v ON d.verifier_id = v.id
        WHERE d.status IN ('approved', 'rejected')
        ORDER BY d.updated_at DESC
        LIMIT 10`,
        (err, results) => {
          if (err) reject(err);
          else resolve(results);
        }
      );
    });

    // Get verifier's own statistics
    const verifierStats = await new Promise((resolve, reject) => {
      db.get(
        `SELECT 
          COUNT(*) as total_verified,
          SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved_count,
          SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected_count,
          AVG(CASE WHEN match_score IS NOT NULL THEN match_score ELSE 0 END) as avg_match_score
        FROM documents 
        WHERE verifier_id = ?`,
        [req.user.id],
        (err, result) => {
          if (err) reject(err);
          else resolve(result);
        }
      );
    });

    res.json({
      success: true,
      data: {
        overall_stats: {
          total_documents: stats.total_documents,
          pending_documents: stats.pending_documents,
          approved_documents: stats.approved_documents,
          rejected_documents: stats.rejected_documents,
          avg_match_score: Math.round(stats.avg_match_score * 100) / 100
        },
        documents_by_type: documentsByType,
        recent_verifications: recentVerifications,
        verifier_stats: {
          total_verified: verifierStats.total_verified,
          approved_count: verifierStats.approved_count,
          rejected_count: verifierStats.rejected_count,
          avg_match_score: Math.round(verifierStats.avg_match_score * 100) / 100
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

// Get KYC applications for verification
router.get('/kyc-applications', [authenticateToken, requireVerifier], async (req, res, next) => {
  try {
    const db = getDatabase();
    const { page = 1, limit = 10, status } = req.query;
    const offset = (page - 1) * limit;
    
    let query = `
      SELECT k.*, u.full_name as customer_name, u.email as customer_email
      FROM kyc_applications k
      JOIN users u ON k.user_id = u.id
    `;
    const params = [];
    
    if (status) {
      query += ' WHERE k.status = ?';
      params.push(status);
    }
    
    query += ' ORDER BY k.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);
    
    const applications = await new Promise((resolve, reject) => {
      db.all(query, params, (err, apps) => {
        if (err) reject(err);
        else resolve(apps);
      });
    });
    
    // Parse JSON fields
    const parsedApplications = applications.map(app => ({
      ...app,
      personal_info: JSON.parse(app.personal_info),
      address_info: JSON.parse(app.address_info),
      document_ids: JSON.parse(app.document_ids)
    }));

    res.json({
      success: true,
      data: {
        applications: parsedApplications,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit)
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

// Verify KYC application
router.post('/kyc-applications/:id/verify', [
  authenticateToken,
  requireVerifier,
  body('action').isIn(['approve', 'reject']),
  body('notes').optional().isLength({ max: 1000 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Invalid input', errors.array());
    }

    const { id } = req.params;
    const { action, notes } = req.body;
    const db = getDatabase();

    // Get KYC application
    const application = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM kyc_applications WHERE id = ?',
        [id],
        (err, app) => {
          if (err) reject(err);
          else resolve(app);
        }
      );
    });

    if (!application) {
      throw new NotFoundError('KYC application not found');
    }

    if (application.status !== 'pending' && application.status !== 'under_review') {
      throw new ValidationError('KYC application has already been processed');
    }

    const newStatus = action === 'approve' ? 'approved' : 'rejected';

    // Update KYC application
    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE kyc_applications SET status = ?, verifier_id = ?, verification_notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [newStatus, req.user.id, notes, id],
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
          [req.user.id, `kyc_${action}`, 'kyc_application', id, notes],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    } catch (auditError) {
      console.error('Failed to log audit:', auditError);
    }

    res.json({
      success: true,
      message: `KYC application ${action}d successfully`,
      data: {
        application_id: id,
        status: newStatus,
        verifier_id: req.user.id,
        notes: notes
      }
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router; 