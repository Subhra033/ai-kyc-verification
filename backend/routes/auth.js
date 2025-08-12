const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { getDatabase } = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { ValidationError, UnauthorizedError } = require('../middleware/errorHandler');
const { sendWelcomeEmail } = require('../services/emailService');

const router = express.Router();

// Login route
router.post('/login', [
  body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email address'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errorDetails = errors.array().map(error => ({
        type: 'field',
        value: error.value,
        msg: error.msg,
        path: error.path,
        location: error.location
      }));
      throw new ValidationError('Invalid input', errorDetails);
    }

    const { email, password } = req.body;
    const db = getDatabase();

    // Find user by email
    const user = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM users WHERE email = ?',
        [email],
        (err, user) => {
          if (err) reject(err);
          else resolve(user);
        }
      );
    });

    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        full_name: user.full_name
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: userWithoutPassword,
        token
      }
    });

  } catch (error) {
    next(error);
  }
});

// Register route (admin only)
router.post('/register', [
  authenticateToken,
  requireAdmin,
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('full_name').isLength({ min: 2 }),
  body('role').isIn(['customer', 'verifier', 'admin']),
  body('phone').optional().matches(/^[\+]?[1-9][\d\s\-\(\)]{0,20}$/).withMessage('Please enter a valid phone number')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Invalid input', errors.array());
    }

    const { email, password, full_name, role, phone } = req.body;
    const db = getDatabase();

    // Check if user already exists
    const existingUser = await new Promise((resolve, reject) => {
      db.get(
        'SELECT id FROM users WHERE email = ?',
        [email],
        (err, user) => {
          if (err) reject(err);
          else resolve(user);
        }
      );
    });

    if (existingUser) {
      throw new ValidationError('User with this email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const result = await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO users (email, password, full_name, role, phone) VALUES (?, ?, ?, ?, ?)',
        [email, hashedPassword, full_name, role, phone],
        function(err) {
          if (err) reject(err);
          else resolve(this);
        }
      );
    });

    // Get created user
    const newUser = await new Promise((resolve, reject) => {
      db.get(
        'SELECT id, email, role, full_name, phone, created_at FROM users WHERE id = ?',
        [result.lastID],
        (err, user) => {
          if (err) reject(err);
          else resolve(user);
        }
      );
    });

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: { user: newUser }
    });

  } catch (error) {
    next(error);
  }
});

// Get current user profile
router.get('/profile', authenticateToken, async (req, res, next) => {
  try {
    const db = getDatabase();
    
    const user = await new Promise((resolve, reject) => {
      db.get(
        'SELECT id, account_id, email, role, full_name, phone, password_changed_at, created_at, account_status, account_type FROM users WHERE id = ?',
        [req.user.id],
        (err, user) => {
          if (err) reject(err);
          else resolve(user);
        }
      );
    });

    if (!user) {
      throw new UnauthorizedError('User not found');
    }

    res.json({
      success: true,
      data: { user }
    });

  } catch (error) {
    next(error);
  }
});

// Update user profile
router.put('/profile', [
  authenticateToken,
  body('full_name').optional().isLength({ min: 2 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('phone').optional().matches(/^(\+91[\-\s]?)?[789]\d{9}$/).withMessage('Please enter a valid Indian phone number (10 digits starting with 7, 8, or 9)')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Invalid input', errors.array());
    }

    const { full_name, email, phone } = req.body;
    const db = getDatabase();

    // Check if email is being changed and if it's already taken
    if (email && email !== req.user.email) {
      const existingUser = await new Promise((resolve, reject) => {
        db.get(
          'SELECT id FROM users WHERE email = ? AND id != ?',
          [email, req.user.id],
          (err, user) => {
            if (err) reject(err);
            else resolve(user);
          }
        );
      });

      if (existingUser) {
        throw new ValidationError('Email already in use');
      }
    }

    // Update user
    await new Promise((resolve, reject) => {
      const updates = [];
      const values = [];
      
      if (full_name) {
        updates.push('full_name = ?');
        values.push(full_name);
      }
      
      if (email) {
        updates.push('email = ?');
        values.push(email);
      }
      
      if (phone) {
        updates.push('phone = ?');
        values.push(phone);
      }
      
      if (updates.length === 0) {
        resolve();
        return;
      }
      
      updates.push('updated_at = CURRENT_TIMESTAMP');
      values.push(req.user.id);
      
      db.run(
        `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
        values,
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    // Get updated user
    const updatedUser = await new Promise((resolve, reject) => {
      db.get(
        'SELECT id, account_id, email, role, full_name, phone, password_changed_at, created_at FROM users WHERE id = ?',
        [req.user.id],
        (err, user) => {
          if (err) reject(err);
          else resolve(user);
        }
      );
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user: updatedUser }
    });

  } catch (error) {
    next(error);
  }
});

// Change password route
router.put('/change-password', [
  authenticateToken,
  body('currentPassword').isLength({ min: 6 }),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters long')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Invalid input', errors.array());
    }

    const { currentPassword, newPassword } = req.body;
    const db = getDatabase();

    // Get current user with password
    const user = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM users WHERE id = ?',
        [req.user.id],
        (err, user) => {
          if (err) reject(err);
          else resolve(user);
        }
      );
    });

    if (!user) {
      throw new UnauthorizedError('User not found');
    }

    // Verify current password
    const isValidPassword = await bcrypt.compare(currentPassword, user.password);
    if (!isValidPassword) {
      throw new UnauthorizedError('Current password is incorrect');
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE users SET password = ?, password_changed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [hashedNewPassword, req.user.id],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    next(error);
  }
});

// Get all users (admin only)
router.get('/users', [authenticateToken, requireAdmin], async (req, res, next) => {
  try {
    const db = getDatabase();
    
    const users = await new Promise((resolve, reject) => {
      db.all(
        'SELECT id, email, role, full_name, phone, created_at FROM users ORDER BY created_at DESC',
        (err, users) => {
          if (err) reject(err);
          else resolve(users);
        }
      );
    });

    res.json({
      success: true,
      data: { users }
    });

  } catch (error) {
    next(error);
  }
});

// Create account with automatic login (Single Sign-On)
router.post('/create-account', [
  body('firstName').isLength({ min: 2 }).withMessage('First name must be at least 2 characters'),
  body('lastName').isLength({ min: 2 }).withMessage('Last name must be at least 2 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email address'),
  body('phone').matches(/^(\+91[\-\s]?)?[789]\d{9}$/).withMessage('Please enter a valid Indian phone number'),
  body('accountType').isIn(['savings', 'current', 'salary', 'student']).withMessage('Please select a valid account type')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError('Invalid input', errors.array());
    }

    const { firstName, lastName, email, phone, accountType } = req.body;
    const db = getDatabase();

    // Check if user already exists
    const existingUser = await new Promise((resolve, reject) => {
      db.get(
        'SELECT id FROM users WHERE email = ?',
        [email],
        (err, user) => {
          if (err) reject(err);
          else resolve(user);
        }
      );
    });

    if (existingUser) {
      throw new ValidationError('An account with this email already exists. Please login instead.');
    }

    // Generate a secure random password for the user
    const tempPassword = Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8);
    const hashedPassword = await bcrypt.hash(tempPassword, 10);

    // Create full name
    const fullName = `${firstName} ${lastName}`;

    // Create user account
    const result = await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO users (email, password, full_name, role, phone, account_type, created_at) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)',
        [email, hashedPassword, fullName, 'customer', phone, accountType],
        function(err) {
          if (err) reject(err);
          else resolve(this);
        }
      );
    });

    // Get created user
    const newUser = await new Promise((resolve, reject) => {
      db.get(
        'SELECT id, email, role, full_name, phone, account_type, created_at FROM users WHERE id = ?',
        [result.lastID],
        (err, user) => {
          if (err) reject(err);
          else resolve(user);
        }
      );
    });

    // Generate JWT token for automatic login
    const token = jwt.sign(
      {
        id: newUser.id,
        email: newUser.email,
        role: newUser.role,
        full_name: newUser.full_name
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Create initial KYC application record
    await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO kyc_applications (
          application_number,
          user_id, 
          personal_info, 
          address_info, 
          document_ids,
          status, 
          created_at
        ) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [
          `KYC${Date.now()}${Math.floor(Math.random() * 1000)}`,
          newUser.id,
          JSON.stringify({
            fullName: fullName,
            email: email,
            phone: phone,
            accountType: accountType
          }),
          JSON.stringify({}),
          JSON.stringify([]),
          'draft'
        ],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    // Send welcome email with temporary password
    const emailResult = await sendWelcomeEmail(email, fullName, tempPassword, accountType);
    
    if (emailResult.success) {
      res.status(201).json({
        success: true,
        message: 'Account created successfully! Welcome to VeriTrust Bank. Please check your email for your temporary password.',
        data: {
          user: newUser,
          token,
          emailSent: true,
          messageId: emailResult.messageId
        }
      });
    } else {
      // If email fails, still create account but inform user
      res.status(201).json({
        success: true,
        message: 'Account created successfully! However, we could not send the welcome email. Please contact support for your temporary password.',
        data: {
          user: newUser,
          token,
          emailSent: false,
          tempPassword: tempPassword // Fallback: include password in response
        }
      });
    }

  } catch (error) {
    next(error);
  }
});

// Get temporary password for SSO users (within 24 hours of creation)
router.get('/temp-password', authenticateToken, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const db = getDatabase();

    // Get user creation time
    const user = await new Promise((resolve, reject) => {
      db.get(
        'SELECT created_at FROM users WHERE id = ?',
        [userId],
        (err, user) => {
          if (err) reject(err);
          else resolve(user);
        }
      );
    });

    if (!user) {
      throw new ValidationError('User not found');
    }

    // Check if user was created within last 24 hours
    const createdAt = new Date(user.created_at);
    const now = new Date();
    const hoursSinceCreation = (now - createdAt) / (1000 * 60 * 60);

    if (hoursSinceCreation >= 24) {
      return res.json({
        success: false,
        message: 'Temporary password is only available for users created within 24 hours'
      });
    }

    // For security reasons, we don't store the actual temporary password
    // Instead, we'll generate a new temporary password and update the user's password
    const tempPassword = Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8);
    const hashedPassword = await bcrypt.hash(tempPassword, 10);

    // Update user's password with new temporary password
    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE users SET password = ? WHERE id = ?',
        [hashedPassword, userId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.json({
      success: true,
      message: 'Temporary password generated successfully',
      data: {
        tempPassword: tempPassword
      }
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router; 