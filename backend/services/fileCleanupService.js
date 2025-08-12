const fs = require('fs').promises;
const path = require('path');
const { getDatabase, query } = require('../config/database');

class FileCleanupService {
  constructor() {
    this.uploadsDir = path.join(__dirname, '../uploads');
    this.tempDir = path.join(__dirname, '../temp');
    this.cleanupInterval = 24 * 60 * 60 * 1000; // 24 hours
    this.maxFileAge = 7 * 24 * 60 * 60 * 1000; // 7 days
    this.isRunning = false;
  }

  // Initialize cleanup service
  async initialize() {
    try {
      // Create directories if they don't exist
      await this.ensureDirectories();
      
      // Start periodic cleanup
      this.startPeriodicCleanup();
      
      console.log('✅ File cleanup service initialized');
    } catch (error) {
      console.error('❌ Failed to initialize file cleanup service:', error);
    }
  }

  // Ensure required directories exist
  async ensureDirectories() {
    const directories = [this.uploadsDir, this.tempDir];
    
    for (const dir of directories) {
      try {
        await fs.access(dir);
      } catch (error) {
        await fs.mkdir(dir, { recursive: true });
        console.log(`📁 Created directory: ${dir}`);
      }
    }
  }

  // Start periodic cleanup
  startPeriodicCleanup() {
    if (this.isRunning) return;
    
    this.isRunning = true;
    
    // Run initial cleanup
    this.performCleanup();
    
    // Schedule periodic cleanup
    setInterval(() => {
      this.performCleanup();
    }, this.cleanupInterval);
    
    console.log('🔄 Periodic file cleanup scheduled');
  }

  // Perform comprehensive cleanup
  async performCleanup() {
    try {
      console.log('🧹 Starting file cleanup...');
      
      const startTime = Date.now();
      let cleanedFiles = 0;
      let cleanedBytes = 0;

      // Clean orphaned files
      const orphanedResult = await this.cleanOrphanedFiles();
      cleanedFiles += orphanedResult.files || 0;
      cleanedBytes += orphanedResult.bytes || 0;

      // Clean temporary files
      const tempResult = await this.cleanTemporaryFiles();
      cleanedFiles += tempResult.files || 0;
      cleanedBytes += tempResult.bytes || 0;

      // Clean old audit logs
      const auditResult = await this.cleanOldAuditLogs();
      cleanedFiles += auditResult.files || 0;
      cleanedBytes += auditResult.bytes || 0;

      // Clean old error logs
      const errorResult = await this.cleanOldErrorLogs();
      cleanedFiles += errorResult.files || 0;
      cleanedBytes += errorResult.bytes || 0;

      const duration = Date.now() - startTime;
      const cleanedMB = (cleanedBytes / (1024 * 1024)).toFixed(2);
      
      console.log(`✅ Cleanup completed in ${duration}ms`);
      console.log(`🗑️  Cleaned ${cleanedFiles} files (${cleanedMB} MB)`);
      
      // Log cleanup metrics
      await this.logCleanupMetrics({
        filesCleaned: cleanedFiles,
        bytesCleaned: cleanedBytes,
        duration: duration,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('❌ File cleanup failed:', error);
    }
  }

  // Clean orphaned files (files in uploads but not in database)
  async cleanOrphanedFiles() {
    try {
      const db = getDatabase();
      if (!db) return { files: 0, bytes: 0 };

      // Get all files in database
      const dbFiles = await query('SELECT filename FROM documents');
      const dbFileSet = new Set(dbFiles.map(f => f.filename));

      // Get all files in uploads directory
      const uploadFiles = await this.getFilesInDirectory(this.uploadsDir);
      
      let cleanedFiles = 0;
      let cleanedBytes = 0;

      for (const file of uploadFiles) {
        if (!dbFileSet.has(file)) {
          const filePath = path.join(this.uploadsDir, file);
          try {
            const stats = await fs.stat(filePath);
            await fs.unlink(filePath);
            cleanedFiles++;
            cleanedBytes += stats.size;
            console.log(`🗑️  Cleaned orphaned file: ${file}`);
          } catch (error) {
            console.error(`Failed to delete orphaned file ${file}:`, error);
          }
        }
      }

      return { files: cleanedFiles, bytes: cleanedBytes };
    } catch (error) {
      console.error('Error cleaning orphaned files:', error);
      return { files: 0, bytes: 0 };
    }
  }

  // Clean temporary files
  async cleanTemporaryFiles() {
    try {
      const tempFiles = await this.getFilesInDirectory(this.tempDir);
      const now = Date.now();
      
      let cleanedFiles = 0;
      let cleanedBytes = 0;

      for (const file of tempFiles) {
        const filePath = path.join(this.tempDir, file);
        try {
          const stats = await fs.stat(filePath);
          const fileAge = now - stats.mtime.getTime();
          
          // Delete files older than maxFileAge
          if (fileAge > this.maxFileAge) {
            await fs.unlink(filePath);
            cleanedFiles++;
            cleanedBytes += stats.size;
            console.log(`🗑️  Cleaned old temp file: ${file}`);
          }
        } catch (error) {
          console.error(`Failed to delete temp file ${file}:`, error);
        }
      }

      return { files: cleanedFiles, bytes: cleanedBytes };
    } catch (error) {
      console.error('Error cleaning temporary files:', error);
      return { files: 0, bytes: 0 };
    }
  }

  // Clean old audit logs (keep last 30 days)
  async cleanOldAuditLogs() {
    try {
      const db = getDatabase();
      if (!db) return { files: 0, bytes: 0 };

      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const result = await query(
        'DELETE FROM audit_logs WHERE created_at < ?',
        [thirtyDaysAgo.toISOString()]
      );

      const deletedCount = result.changes || 0;
      console.log(`🗑️  Cleaned ${deletedCount} old audit logs`);
      return { files: deletedCount, bytes: 0 };
    } catch (error) {
      console.error('Error cleaning old audit logs:', error);
      return { files: 0, bytes: 0 };
    }
  }

  // Clean old error logs
  async cleanOldErrorLogs() {
    try {
      const db = getDatabase();
      if (!db) return { files: 0, bytes: 0 };

      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const result = await query(
        'DELETE FROM audit_logs WHERE action = "ERROR" AND created_at < ?',
        [sevenDaysAgo.toISOString()]
      );

      const deletedCount = result.changes || 0;
      console.log(`🗑️  Cleaned ${deletedCount} old error logs`);
      return { files: deletedCount, bytes: 0 };
    } catch (error) {
      console.error('Error cleaning old error logs:', error);
      return { files: 0, bytes: 0 };
    }
  }

  // Get all files in a directory
  async getFilesInDirectory(dir) {
    try {
      const files = await fs.readdir(dir);
      const fileStats = await Promise.all(
        files.map(async (file) => {
          try {
            const filePath = path.join(dir, file);
            const stats = await fs.stat(filePath);
            return stats.isFile() ? file : null;
          } catch (error) {
            return null;
          }
        })
      );
      return fileStats.filter(Boolean);
    } catch (error) {
      console.error(`Error reading directory ${dir}:`, error);
      return [];
    }
  }

  // Log cleanup metrics
  async logCleanupMetrics(metrics) {
    try {
      const db = getDatabase();
      if (!db) return;

      await query(
        'INSERT INTO audit_logs (action, resource_type, details) VALUES (?, ?, ?)',
        ['CLEANUP', 'system_maintenance', JSON.stringify(metrics)]
      );
    } catch (error) {
      console.error('Failed to log cleanup metrics:', error);
    }
  }

  // Manual cleanup trigger
  async triggerCleanup() {
    console.log('🔄 Manual cleanup triggered');
    await this.performCleanup();
  }

  // Get disk usage statistics
  async getDiskUsage() {
    try {
      const uploadsStats = await this.getDirectorySize(this.uploadsDir);
      const tempStats = await this.getDirectorySize(this.tempDir);
      
      return {
        uploads: {
          files: uploadsStats.files,
          size: uploadsStats.size,
          sizeMB: (uploadsStats.size / (1024 * 1024)).toFixed(2)
        },
        temp: {
          files: tempStats.files,
          size: tempStats.size,
          sizeMB: (tempStats.size / (1024 * 1024)).toFixed(2)
        },
        total: {
          files: uploadsStats.files + tempStats.files,
          size: uploadsStats.size + tempStats.size,
          sizeMB: ((uploadsStats.size + tempStats.size) / (1024 * 1024)).toFixed(2)
        }
      };
    } catch (error) {
      console.error('Error getting disk usage:', error);
      return null;
    }
  }

  // Get directory size and file count
  async getDirectorySize(dir) {
    try {
      const files = await this.getFilesInDirectory(dir);
      let totalSize = 0;
      
      for (const file of files) {
        try {
          const filePath = path.join(dir, file);
          const stats = await fs.stat(filePath);
          totalSize += stats.size;
        } catch (error) {
          // Skip files that can't be accessed
        }
      }
      
      return { files: files.length, size: totalSize };
    } catch (error) {
      return { files: 0, size: 0 };
    }
  }

  // Stop cleanup service
  stop() {
    this.isRunning = false;
    console.log('🛑 File cleanup service stopped');
  }
}

// Create singleton instance
const fileCleanupService = new FileCleanupService();

module.exports = fileCleanupService;
