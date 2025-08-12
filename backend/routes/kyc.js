const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken, requireCustomer } = require('../middleware/auth');
const { ValidationError } = require('../middleware/errorHandler');
const { getDatabase, generateApplicationNumber } = require('../config/database');

const router = express.Router();

// Submit KYC Application
router.post('/application', [
  authenticateToken,
  requireCustomer,
  body('fullName').isLength({ min: 2 }).withMessage('Full name is required'),
  body('dateOfBirth').notEmpty().withMessage('Date of birth is required'),
  body('gender').isIn(['male', 'female', 'other']).withMessage('Valid gender is required'),
  body('nationality').isIn(['indian', 'american', 'british', 'canadian', 'australian', 'german', 'french', 'japanese', 'chinese', 'singaporean', 'other']).withMessage('Valid nationality is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('phone').matches(/^(\+91[\-\s]?)?[789]\d{9}$/).withMessage('Valid Indian phone number is required'),
  body('addressLine1').isLength({ min: 5 }).withMessage('Address line 1 is required'),
  body('city').isLength({ min: 2 }).withMessage('City is required'),
  body('state').isLength({ min: 2 }).withMessage('State is required'),
  body('pincode').isLength({ min: 6, max: 6 }).withMessage('Valid pincode is required'),
  body('country').isLength({ min: 2 }).withMessage('Country is required'),
  body('occupation').isLength({ min: 2 }).withMessage('Occupation is required'),
  body('sourceOfFunds').isIn(['salary', 'business', 'investment', 'inheritance', 'other']).withMessage('Valid source of funds is required'),
  body('purposeOfAccount').isIn(['personal', 'business', 'investment', 'savings', 'other']).withMessage('Valid purpose is required'),
  body('agreeToTerms').isBoolean().custom(value => value === true).withMessage('Terms agreement is required'),
  body('agreeToDataProcessing').isBoolean().custom(value => value === true).withMessage('Data processing agreement is required')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Invalid input', errors.array());
    }

    const db = getDatabase();
    const kycData = {
      ...req.body,
      userId: req.user.id,
      status: 'pending',
      submittedAt: new Date().toISOString()
    };

    // Check if KYC application already exists
    const existingKYC = await new Promise((resolve, reject) => {
      db.get(
        'SELECT id FROM kyc_applications WHERE user_id = ?',
        [req.user.id],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    // Update user's email if it has changed
    if (kycData.email !== req.user.email) {
      // Check if the new email is already taken by another user
      const existingUser = await new Promise((resolve, reject) => {
        db.get(
          'SELECT id FROM users WHERE email = ? AND id != ?',
          [kycData.email, req.user.id],
          (err, user) => {
            if (err) reject(err);
            else resolve(user);
          }
        );
      });

      if (existingUser) {
        throw new ValidationError('Email already in use by another user');
      }

      // Update user's email
      await new Promise((resolve, reject) => {
        db.run(
          'UPDATE users SET email = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
          [kycData.email, req.user.id],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }

    if (existingKYC) {
      // Update existing application
      await new Promise((resolve, reject) => {
        db.run(
          `UPDATE kyc_applications SET 
           personal_info = ?, 
           address_info = ?, 
           document_ids = ?,
           status = ?, 
           updated_at = CURRENT_TIMESTAMP 
           WHERE user_id = ?`,
          [
            JSON.stringify({
              fullName: kycData.fullName,
              dateOfBirth: kycData.dateOfBirth,
              gender: kycData.gender,
              nationality: kycData.nationality,
              maritalStatus: kycData.maritalStatus,
              email: kycData.email,
              phone: kycData.phone,
              alternatePhone: kycData.alternatePhone,
              occupation: kycData.occupation,
              employerName: kycData.employerName,
              annualIncome: kycData.annualIncome,
              sourceOfFunds: kycData.sourceOfFunds,
              purposeOfAccount: kycData.purposeOfAccount,
              expectedMonthlyTransactions: kycData.expectedMonthlyTransactions
            }),
            JSON.stringify({
              addressLine1: kycData.addressLine1,
              addressLine2: kycData.addressLine2 || '',
              city: kycData.city,
              state: kycData.state,
              pincode: kycData.pincode,
              country: kycData.country,
              addressType: kycData.addressType
            }),
            JSON.stringify([]), // Empty array for document_ids initially
            kycData.status,
            req.user.id
          ],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    } else {
      // Create new application
      const applicationNumber = generateApplicationNumber();
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT INTO kyc_applications (
            application_number,
            user_id, 
            personal_info, 
            address_info, 
            document_ids,
            status, 
            created_at, 
            updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
          [
            applicationNumber,
            req.user.id,
            JSON.stringify({
              fullName: kycData.fullName,
              dateOfBirth: kycData.dateOfBirth,
              gender: kycData.gender,
              nationality: kycData.nationality,
              maritalStatus: kycData.maritalStatus,
              email: kycData.email,
              phone: kycData.phone,
              alternatePhone: kycData.alternatePhone,
              occupation: kycData.occupation,
              employerName: kycData.employerName,
              annualIncome: kycData.annualIncome,
              sourceOfFunds: kycData.sourceOfFunds,
              purposeOfAccount: kycData.purposeOfAccount,
              expectedMonthlyTransactions: kycData.expectedMonthlyTransactions
            }),
            JSON.stringify({
              addressLine1: kycData.addressLine1,
              addressLine2: kycData.addressLine2 || '',
              city: kycData.city,
              state: kycData.state,
              pincode: kycData.pincode,
              country: kycData.country,
              addressType: kycData.addressType
            }),
            JSON.stringify([]), // Empty array for document_ids initially
            kycData.status
          ],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }

    res.json({
      success: true,
      message: 'KYC application submitted successfully',
      data: {
        status: 'submitted',
        nextStep: 'document_upload'
      }
    });

  } catch (error) {
    next(error);
  }
});

// Save KYC Draft
router.post('/draft', [
  authenticateToken,
  requireCustomer
], async (req, res, next) => {
  try {
    const db = getDatabase();
    const kycData = {
      ...req.body,
      userId: req.user.id,
      status: 'draft'
    };

    // Update user's email if it has changed (for draft saves too)
    if (kycData.email && kycData.email !== req.user.email) {
      // Check if the new email is already taken by another user
      const existingUser = await new Promise((resolve, reject) => {
        db.get(
          'SELECT id FROM users WHERE email = ? AND id != ?',
          [kycData.email, req.user.id],
          (err, user) => {
            if (err) reject(err);
            else resolve(user);
          }
        );
      });

      if (existingUser) {
        throw new ValidationError('Email already in use by another user');
      }

      // Update user's email
      await new Promise((resolve, reject) => {
        db.run(
          'UPDATE users SET email = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
          [kycData.email, req.user.id],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }

        // Use UPSERT approach to handle both insert and update
    const personalInfo = JSON.stringify({
      fullName: kycData.fullName,
      dateOfBirth: kycData.dateOfBirth,
      gender: kycData.gender,
      nationality: kycData.nationality,
      maritalStatus: kycData.maritalStatus,
      email: kycData.email,
      phone: kycData.phone,
      alternatePhone: kycData.alternatePhone,
      occupation: kycData.occupation,
      employerName: kycData.employerName,
      annualIncome: kycData.annualIncome,
      sourceOfFunds: kycData.sourceOfFunds,
      purposeOfAccount: kycData.purposeOfAccount,
      expectedMonthlyTransactions: kycData.expectedMonthlyTransactions
    });

    const addressInfo = JSON.stringify({
      addressLine1: kycData.addressLine1,
      addressLine2: kycData.addressLine2 || '',
      city: kycData.city,
      state: kycData.state,
      pincode: kycData.pincode,
      country: kycData.country,
      addressType: kycData.addressType
    });

    // Try to update existing application first
    const updateResult = await new Promise((resolve, reject) => {
      db.run(
        `UPDATE kyc_applications SET 
         personal_info = ?, 
         address_info = ?, 
         document_ids = ?,
         status = ?, 
         updated_at = CURRENT_TIMESTAMP 
         WHERE user_id = ?`,
        [
          personalInfo,
          addressInfo,
          JSON.stringify([]), // Empty array for document_ids initially
          kycData.status,
          req.user.id
        ],
        function(err) {
          if (err) reject(err);
          else resolve(this.changes);
        }
      );
    });

    // If no rows were updated, create a new application
    if (updateResult === 0) {
      const applicationNumber = generateApplicationNumber();
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT INTO kyc_applications (
            application_number,
            user_id, 
            personal_info, 
            address_info, 
            document_ids,
            status, 
            created_at, 
            updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
          [
            applicationNumber,
            req.user.id,
            personalInfo,
            addressInfo,
            JSON.stringify([]), // Empty array for document_ids initially
            kycData.status
          ],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }

    res.json({
      success: true,
      message: 'KYC draft saved successfully'
    });

  } catch (error) {
    console.error('Draft save error:', error);
    
    // Handle unique constraint violation for application_number
    if (error.message && error.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({
        success: false,
        error: {
          message: 'Application already exists. Please try again.'
        }
      });
    }
    
    // Handle other database errors
    if (error.code === 'SQLITE_CONSTRAINT') {
      return res.status(409).json({
        success: false,
        error: {
          message: 'Resource already exists. Please try again.'
        }
      });
    }
    
    next(error);
  }
});

// Get KYC Application Status
router.get('/status', authenticateToken, async (req, res, next) => {
  try {
    const db = getDatabase();
    
    const kycApplication = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM kyc_applications WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
        [req.user.id],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    // Check if this is a proper KYC application or just an SSO draft
    let hasApplication = false;
    let status = null;
    
    if (kycApplication) {
      // Parse both personal info and address info to check if it's a full KYC application
      const personalInfo = JSON.parse(kycApplication.personal_info || '{}');
      const addressInfo = JSON.parse(kycApplication.address_info || '{}');
      
      // Check if this is a full KYC application (has required fields beyond basic SSO info)
      const hasFullKYCData = personalInfo.dateOfBirth && 
                            personalInfo.gender && 
                            personalInfo.nationality && 
                            personalInfo.occupation && 
                            personalInfo.sourceOfFunds && 
                            personalInfo.purposeOfAccount &&
                            (personalInfo.addressLine1 || addressInfo.addressLine1) && 
                            (personalInfo.city || addressInfo.city) && 
                            (personalInfo.state || addressInfo.state) && 
                            (personalInfo.pincode || addressInfo.pincode) && 
                            (personalInfo.country || addressInfo.country);
      
      if (hasFullKYCData) {
        // This is a proper KYC application
        hasApplication = true;
        status = kycApplication.status;
      } else {
        // This is just an SSO draft with basic info, treat as "not started"
        hasApplication = false;
        status = 'not_started';
      }
    }

    res.json({
      success: true,
      data: {
        hasApplication: hasApplication,
        status: status,
        application: kycApplication
      }
    });

  } catch (error) {
    next(error);
  }
});

// Get KYC Application Data
router.get('/application', authenticateToken, async (req, res, next) => {
  try {
    const db = getDatabase();
    
    const kycApplication = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM kyc_applications WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
        [req.user.id],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (!kycApplication) {
      return res.json({
        success: true,
        data: null
      });
    }

    // Parse the JSON data
    const personalInfo = JSON.parse(kycApplication.personal_info || '{}');
    const addressInfo = JSON.parse(kycApplication.address_info || '{}');

    res.json({
      success: true,
      data: {
        ...kycApplication,
        personal_info: personalInfo,
        address_info: addressInfo
      }
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router; 