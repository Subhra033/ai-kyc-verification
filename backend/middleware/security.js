const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const hpp = require('hpp');
const mongoSanitize = require('express-mongo-sanitize');
const validator = require('validator');
const cors = require('cors');

// Input sanitization function
const sanitizeInput = (input) => {
  if (typeof input === 'string') {
    return validator.escape(validator.trim(input));
  }
  if (typeof input === 'object' && input !== null) {
    const sanitized = {};
    for (const [key, value] of Object.entries(input)) {
      sanitized[key] = sanitizeInput(value);
    }
    return sanitized;
  }
  return input;
};

// XSS Protection middleware
const xssProtection = (req, res, next) => {
  // Sanitize request body
  if (req.body) {
    req.body = sanitizeInput(req.body);
  }
  
  // Sanitize query parameters
  if (req.query) {
    req.query = sanitizeInput(req.query);
  }
  
  // Sanitize URL parameters
  if (req.params) {
    req.params = sanitizeInput(req.params);
  }
  
  next();
};

// Enhanced rate limiting
const createRateLimiters = () => {
  return {
    // General API rate limiter - more lenient for frontend
    general: rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 2000, // Increased limit for frontend usage
      message: {
        error: 'Too many requests from this IP, please try again later.',
        retryAfter: '15 minutes'
      },
      standardHeaders: true,
      legacyHeaders: false,
      handler: (req, res) => {
        res.status(429).json({
          success: false,
          error: {
            message: 'Too many requests from this IP, please try again later.',
            statusCode: 429,
            retryAfter: '15 minutes'
          }
        });
      }
    }),

    // Authentication rate limiter - more lenient
    auth: rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 20, // Increased from 10 to 20 for better UX
      message: {
        error: 'Too many login attempts, please try again later.',
        retryAfter: '15 minutes'
      },
      skipSuccessfulRequests: true,
      skipFailedRequests: false,
      handler: (req, res) => {
        res.status(429).json({
          success: false,
          error: {
            message: 'Too many login attempts, please try again later.',
            statusCode: 429,
            retryAfter: '15 minutes'
          }
        });
      }
    }),

    // File upload rate limiter
    upload: rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 20, // limit each IP to 20 uploads per 15 minutes
      message: {
        error: 'Too many file uploads, please try again later.',
        retryAfter: '15 minutes'
      },
      skipSuccessfulRequests: false,
      skipFailedRequests: false,
      handler: (req, res) => {
        res.status(429).json({
          success: false,
          error: {
            message: 'Too many file uploads, please try again later.',
            statusCode: 429,
            retryAfter: '15 minutes'
          }
        });
      }
    }),

    // OCR processing rate limiter
    ocr: rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 50, // limit each IP to 50 OCR requests per 15 minutes
      message: {
        error: 'Too many OCR processing requests, please try again later.',
        retryAfter: '15 minutes'
      },
      skipSuccessfulRequests: false,
      skipFailedRequests: false,
      handler: (req, res) => {
        res.status(429).json({
          success: false,
          error: {
            message: 'Too many OCR processing requests, please try again later.',
            statusCode: 429,
            retryAfter: '15 minutes'
          }
        });
      }
    })
  };
};

// Input validation middleware
const validateInput = (schema) => {
  return (req, res, next) => {
    try {
      const sanitizedBody = sanitizeInput(req.body);
      const sanitizedQuery = sanitizeInput(req.query);
      const sanitizedParams = sanitizeInput(req.params);

      req.body = sanitizedBody;
      req.query = sanitizedQuery;
      req.params = sanitizedParams;

      if (schema) {
        const { error } = schema.validate(req.body);
        if (error) {
          return res.status(400).json({
            success: false,
            error: {
              message: 'Validation Error',
              statusCode: 400,
              details: error.details.map(detail => ({
                field: detail.path.join('.'),
                message: detail.message
              }))
            }
          });
        }
      }
      next();
    } catch (error) {
      next(error);
    }
  };
};

// File upload security middleware
const fileUploadSecurity = (req, res, next) => {
  // Check file size limits
  const maxFileSize = 10 * 1024 * 1024; // 10MB
  const maxFiles = 5;

  if (req.files && req.files.length > maxFiles) {
    return res.status(413).json({
      success: false,
      error: {
        message: `Maximum ${maxFiles} files allowed per upload`,
        statusCode: 413
      }
    });
  }

  if (req.files) {
    for (const file of req.files) {
      if (file.size > maxFileSize) {
        return res.status(413).json({
          success: false,
          error: {
            message: `File ${file.originalname} is too large. Maximum size is 10MB`,
            statusCode: 413
          }
        });
      }

      // Validate file type
      const allowedMimeTypes = [
        'image/jpeg',
        'image/png',
        'image/jpg',
        'application/pdf',
        'image/webp'
      ];

      if (!allowedMimeTypes.includes(file.mimetype)) {
        return res.status(400).json({
          success: false,
          error: {
            message: `File type ${file.mimetype} is not allowed`,
            statusCode: 400
          }
        });
      }

      // Check for malicious file extensions
      const maliciousExtensions = ['.exe', '.bat', '.cmd', '.com', '.pif', '.scr', '.vbs'];
      const fileExtension = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
      
      if (maliciousExtensions.includes(fileExtension)) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Malicious file type detected',
            statusCode: 400
          }
        });
      }
    }
  }

  next();
};

// Session security middleware
const sessionSecurity = (req, res, next) => {
  // Set security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  
  next();
};

// Brute force protection
const bruteForceProtection = (req, res, next) => {
  const clientIP = req.ip || req.connection.remoteAddress;
  const key = `brute_force:${clientIP}`;
  
  // This would integrate with Redis in production
  // For now, we'll use a simple in-memory store
  if (!req.app.locals.bruteForceStore) {
    req.app.locals.bruteForceStore = new Map();
  }
  
  const attempts = req.app.locals.bruteForceStore.get(key) || 0;
  
  if (attempts > 10) { // Increased from 5 to 10
    return res.status(429).json({
      success: false,
      error: {
        message: 'Too many failed attempts. Please try again later.',
        statusCode: 429
      }
    });
  }
  
  next();
};

// Security middleware configuration
const securityMiddleware = (app) => {
  const rateLimiters = createRateLimiters();

  // CORS Configuration
  app.use(cors({
    origin: process.env.NODE_ENV === 'production' 
      ? ['https://veritrustbank.com', 'https://www.veritrustbank.com']
      : ['http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    exposedHeaders: ['X-Total-Count']
  }));

  // Basic security headers
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "blob:", "https:"],
        connectSrc: ["'self'"],
        frameSrc: ["'none'"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: []
      }
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" }
  }));

  // XSS protection
  app.use(xssProtection);

  // Prevent parameter pollution
  app.use(hpp());

  // Prevent NoSQL injection
  app.use(mongoSanitize());

  // Session security
  app.use(sessionSecurity);

  // Apply rate limiting - less aggressive for development
  if (process.env.NODE_ENV === 'production') {
    app.use('/api/auth', rateLimiters.auth);
    app.use('/api/documents/upload', rateLimiters.upload);
    app.use('/api/ocr', rateLimiters.ocr);
    app.use('/api/', rateLimiters.general);
  } else {
    // More lenient rate limiting for development
    app.use('/api/auth', rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 50, // Very lenient for development
      skipSuccessfulRequests: true,
      skipFailedRequests: false
    }));
  }

  // File upload security
  app.use('/api/documents/upload', fileUploadSecurity);

  // Brute force protection for auth routes
  app.use('/api/auth/login', bruteForceProtection);

  return {
    validateInput,
    sanitizeInput,
    fileUploadSecurity,
    sessionSecurity,
    bruteForceProtection,
    xssProtection
  };
};

module.exports = securityMiddleware;
