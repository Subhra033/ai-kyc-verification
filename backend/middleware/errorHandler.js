const { getDatabase } = require('../config/database');

// Error types
class ValidationError extends Error {
  constructor(message, details = null) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = 400;
    this.details = details;
  }
}

class UnauthorizedError extends Error {
  constructor(message = 'Unauthorized') {
    super(message);
    this.name = 'UnauthorizedError';
    this.statusCode = 401;
  }
}

class ForbiddenError extends Error {
  constructor(message = 'Forbidden') {
    super(message);
    this.name = 'ForbiddenError';
    this.statusCode = 403;
  }
}

class NotFoundError extends Error {
  constructor(message = 'Resource not found') {
    super(message);
    this.name = 'NotFoundError';
    this.statusCode = 404;
  }
}

class ConflictError extends Error {
  constructor(message = 'Resource already exists') {
    super(message);
    this.name = 'ConflictError';
    this.statusCode = 409;
  }
}

class RateLimitError extends Error {
  constructor(message = 'Too many requests') {
    super(message);
    this.name = 'RateLimitError';
    this.statusCode = 429;
  }
}

// Enhanced logging
const logError = (error, req) => {
  const errorLog = {
    timestamp: new Date().toISOString(),
    error: {
      name: error.name,
      message: error.message,
      stack: error.stack,
      statusCode: error.statusCode || 500
    },
    request: {
      method: req.method,
      url: req.url,
      ip: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent'),
      userId: req.user?.id || null
    },
    environment: process.env.NODE_ENV
  };

  // Log to console in development
  if (process.env.NODE_ENV === 'development') {
    console.error('🚨 Error Details:', JSON.stringify(errorLog, null, 2));
  } else {
    // In production, log structured error
    console.error('🚨 Application Error:', JSON.stringify(errorLog));
  }

  // Store error in database for monitoring
  storeErrorLog(errorLog).catch(dbError => {
    console.error('Failed to store error log:', dbError);
  });
};

// Store error log in database
const storeErrorLog = async (errorLog) => {
  try {
    const db = getDatabase();
    if (!db) return;

    await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO audit_logs (user_id, action, resource_type, details, ip_address, user_agent) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          errorLog.request.userId,
          'ERROR',
          'api_error',
          JSON.stringify(errorLog),
          errorLog.request.ip,
          errorLog.request.userAgent
        ],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  } catch (error) {
    console.error('Failed to store error log in database:', error);
  }
};

// Performance monitoring
const performanceMonitor = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const logData = {
      timestamp: new Date().toISOString(),
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip || req.connection.remoteAddress
    };

    // Log slow requests
    if (duration > 1000) {
      console.warn('🐌 Slow Request:', JSON.stringify(logData));
    }

    // Log 4xx and 5xx errors
    if (res.statusCode >= 400) {
      console.error('❌ Error Response:', JSON.stringify(logData));
    }
  });

  next();
};

// Enhanced error handler
const errorHandler = (err, req, res, next) => {
  // Log the error
  logError(err, req);

  // Default error
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let details = null;

  // Handle specific error types
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation Error';
    details = err.details;
  } else if (err.name === 'UnauthorizedError') {
    statusCode = 401;
    message = 'Unauthorized';
  } else if (err.name === 'ForbiddenError') {
    statusCode = 403;
    message = 'Forbidden';
  } else if (err.name === 'NotFoundError') {
    statusCode = 404;
    message = 'Resource not found';
  } else if (err.name === 'ConflictError') {
    statusCode = 409;
    message = 'Resource already exists';
  } else if (err.name === 'RateLimitError') {
    statusCode = 429;
    message = 'Too many requests';
  } else if (err.code === 'SQLITE_CONSTRAINT') {
    statusCode = 409;
    message = 'Resource already exists';
  } else if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 413;
    message = 'File too large';
  } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    statusCode = 400;
    message = 'Unexpected file field';
  } else if (err.code === 'ENOENT') {
    statusCode = 404;
    message = 'File not found';
  } else if (err.code === 'EACCES') {
    statusCode = 403;
    message = 'Permission denied';
  }

  // Don't leak error details in production
  if (process.env.NODE_ENV === 'production' && statusCode === 500) {
    message = 'Internal Server Error';
    details = null;
  }

  // Consistent error response format
  const errorResponse = {
    success: false,
    error: {
      message,
      statusCode,
      timestamp: new Date().toISOString(),
      path: req.path,
      method: req.method,
      requestId: req.headers['x-request-id'] || generateRequestId()
    }
  };

  if (details && process.env.NODE_ENV !== 'production') {
    errorResponse.error.details = details;
  }

  // Always show validation error details for debugging
  if (err.name === 'ValidationError' && err.details) {
    errorResponse.error.details = err.details;
  }

  // Set appropriate headers
  res.setHeader('X-Request-ID', errorResponse.error.requestId);
  
  if (statusCode === 429) {
    res.setHeader('Retry-After', '900'); // 15 minutes
  }

  res.status(statusCode).json(errorResponse);
};

// Generate unique request ID
const generateRequestId = () => {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Request ID middleware
const requestIdMiddleware = (req, res, next) => {
  req.id = req.headers['x-request-id'] || generateRequestId();
  res.setHeader('X-Request-ID', req.id);
  next();
};

// Async error wrapper
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Validation helper
const validateRequired = (data, fields) => {
  const missing = [];
  for (const field of fields) {
    if (!data[field] || (typeof data[field] === 'string' && data[field].trim() === '')) {
      missing.push(field);
    }
  }
  
  if (missing.length > 0) {
    throw new ValidationError(`Missing required fields: ${missing.join(', ')}`, {
      missing: missing
    });
  }
};

// Sanitization helper
const sanitizeString = (str) => {
  if (typeof str !== 'string') return str;
  return str.trim().replace(/[<>]/g, '');
};

// Rate limiting helper
const checkRateLimit = (req, res, next) => {
  const clientIP = req.ip || req.connection.remoteAddress;
  const key = `rate_limit:${clientIP}`;
  
  if (!req.app.locals.rateLimitStore) {
    req.app.locals.rateLimitStore = new Map();
  }
  
  const now = Date.now();
  const windowMs = 15 * 60 * 1000; // 15 minutes
  const maxRequests = 100;
  
  const clientData = req.app.locals.rateLimitStore.get(key) || { count: 0, resetTime: now + windowMs };
  
  if (now > clientData.resetTime) {
    clientData.count = 1;
    clientData.resetTime = now + windowMs;
  } else {
    clientData.count++;
  }
  
  req.app.locals.rateLimitStore.set(key, clientData);
  
  if (clientData.count > maxRequests) {
    return res.status(429).json({
      success: false,
      error: {
        message: 'Too many requests',
        statusCode: 429,
        retryAfter: Math.ceil((clientData.resetTime - now) / 1000)
      }
    });
  }
  
  next();
};

module.exports = {
  errorHandler,
  performanceMonitor,
  requestIdMiddleware,
  asyncHandler,
  validateRequired,
  sanitizeString,
  checkRateLimit,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  RateLimitError
}; 