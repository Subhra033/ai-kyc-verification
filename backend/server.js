const express = require('express');
const compression = require('compression');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config();

// Set fallback environment variables if not present
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'veriky_ai_super_secret_key_2024_secure_jwt_token';
}
if (!process.env.PORT) {
  process.env.PORT = 5001;
}
if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'development';
}

const authRoutes = require('./routes/auth');
const documentRoutes = require('./routes/documents');
const ocrRoutes = require('./routes/ocr');
const aiRoutes = require('./routes/ai');
const verifierRoutes = require('./routes/verifier');
const kycRoutes = require('./routes/kyc');
const geminiRoutes = require('./routes/gemini');

const { initializeDatabase } = require('./config/database');
const { errorHandler, performanceMonitor, requestIdMiddleware } = require('./middleware/errorHandler');
const securityMiddleware = require('./middleware/security');
const fileCleanupService = require('./services/fileCleanupService');

const app = express();
const PORT = process.env.PORT || 5000;

// Apply comprehensive security middleware
const security = securityMiddleware(app);

// Request ID middleware
app.use(requestIdMiddleware);

// Performance monitoring
app.use(performanceMonitor);

// Middleware
app.use(compression());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'VeriKYC AI Backend',
    version: '3.0.0',
    requestId: req.id
  });
});

// System status endpoint
app.get('/api/system/status', async (req, res) => {
  try {
    const diskUsage = await fileCleanupService.getDiskUsage();
    res.json({
      success: true,
      data: {
        diskUsage,
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        version: '3.0.0'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: {
        message: 'Failed to get system status',
        statusCode: 500
      }
    });
  }
});

// Manual cleanup trigger endpoint
app.post('/api/system/cleanup', async (req, res) => {
  try {
    await fileCleanupService.triggerCleanup();
    res.json({
      success: true,
      message: 'Cleanup completed successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: {
        message: 'Cleanup failed',
        statusCode: 500
      }
    });
  }
});

// API Routes with input validation
app.use('/api/auth', security.validateInput(), authRoutes);
app.use('/api/documents', security.validateInput(), documentRoutes);
app.use('/api/ocr', security.validateInput(), ocrRoutes);
app.use('/api/ai', security.validateInput(), aiRoutes);
app.use('/api/verifier', security.validateInput(), verifierRoutes);
app.use('/api/kyc', security.validateInput(), kycRoutes);
app.use('/api/gemini', security.validateInput(), geminiRoutes);

// Error handling
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    success: false,
    error: {
      message: 'Route not found',
      statusCode: 404,
      path: req.path,
      method: req.method,
      requestId: req.id
    }
  });
});

// Initialize database and start server
async function startServer() {
  try {
    await initializeDatabase();
    console.log('✅ Database initialized successfully');
    
    // Initialize file cleanup service
    await fileCleanupService.initialize();
    console.log('✅ File cleanup service initialized');
    
    app.listen(PORT, () => {
      console.log(`🚀 VeriKYC AI Backend running on port ${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/health`);
      console.log(`🔗 API Base URL: http://localhost:${PORT}/api`);
      console.log(`🔒 Security: Enhanced protection enabled`);
      console.log(`📈 Performance: Monitoring enabled`);
      console.log(`🧹 File cleanup: Automatic cleanup enabled`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('\n🔄 Received SIGTERM, shutting down gracefully...');
  try {
    fileCleanupService.stop();
    console.log('✅ File cleanup service stopped');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
});

startServer();

module.exports = app; 