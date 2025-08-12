const jwt = require('jsonwebtoken');
const { getDatabase } = require('../config/database');
const { UnauthorizedError, ForbiddenError } = require('./errorHandler');

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return next(new UnauthorizedError('Access token required'));
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return next(new UnauthorizedError('Invalid or expired token'));
    }
    
    req.user = user;
    next();
  });
};

const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    if (!roles.includes(req.user.role)) {
      return next(new ForbiddenError('Insufficient permissions'));
    }

    next();
  };
};

const requireCustomer = requireRole(['customer']);
const requireVerifier = requireRole(['verifier', 'admin']);
const requireAdmin = requireRole(['admin']);

const getUserById = async (userId) => {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.get(
      'SELECT id, email, role, full_name, phone, created_at FROM users WHERE id = ?',
      [userId],
      (err, user) => {
        if (err) {
          reject(err);
        } else {
          resolve(user);
        }
      }
    );
  });
};

const logAudit = async (userId, action, resourceType, resourceId, details = null) => {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.run(
      'INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details, ip_address, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [userId, action, resourceType, resourceId, details, req.ip, req.get('User-Agent')],
      (err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      }
    );
  });
};

module.exports = {
  authenticateToken,
  requireRole,
  requireCustomer,
  requireVerifier,
  requireAdmin,
  getUserById,
  logAudit
}; 