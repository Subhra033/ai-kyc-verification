const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs').promises;
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'data/veriky.db');
const uploadsDir = path.join(__dirname, 'uploads');
const tempDir = path.join(__dirname, 'temp');

console.log('🧹 Starting comprehensive data cleanup...');

// Connect to database
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ Error opening database:', err);
    process.exit(1);
  }
  console.log('✅ Connected to database');
});

// Clear all data except demo accounts
const clearAllData = async () => {
  return new Promise((resolve, reject) => {
    console.log('🗑️  Clearing all data from database...');
    
    db.serialize(() => {
      db.run('BEGIN TRANSACTION');
      
      try {
        // Clear all tables except users (we'll handle users separately)
        const tablesToClear = [
          'documents',
          'kyc_applications', 
          'audit_logs',
          'verification_activities'
        ];
        
        tablesToClear.forEach(table => {
          db.run(`DELETE FROM ${table}`, (err) => {
            if (err) {
              console.error(`❌ Error clearing ${table}:`, err);
            } else {
              console.log(`✅ Cleared ${table} table`);
            }
          });
        });
        
        // Reset user login attempts and keep only demo accounts
        db.run(`
          UPDATE users 
          SET login_attempts = 0, 
              last_login_attempt = NULL,
              account_status = 'active'
          WHERE email IN (
            'admin@veritrustbank.com',
            'verifier1@veritrustbank.com', 
            'customer1@example.com',
            'customer@demo.com'
          )
        `, (err) => {
          if (err) {
            console.error('❌ Error updating demo users:', err);
          } else {
            console.log('✅ Reset demo user login attempts');
          }
        });
        
        // Delete any non-demo users
        db.run(`
          DELETE FROM users 
          WHERE email NOT IN (
            'admin@veritrustbank.com',
            'verifier1@veritrustbank.com',
            'customer1@example.com', 
            'customer@demo.com'
          )
        `, (err) => {
          if (err) {
            console.error('❌ Error deleting non-demo users:', err);
          } else {
            console.log('✅ Deleted non-demo users');
          }
        });
        
        // Reset auto-increment counters
        const resetCounters = [
          'DELETE FROM sqlite_sequence WHERE name = "documents"',
          'DELETE FROM sqlite_sequence WHERE name = "kyc_applications"',
          'DELETE FROM sqlite_sequence WHERE name = "audit_logs"',
          'DELETE FROM sqlite_sequence WHERE name = "verification_activities"'
        ];
        
        resetCounters.forEach(sql => {
          db.run(sql, (err) => {
            if (err) {
              console.error('❌ Error resetting counters:', err);
            }
          });
        });
        
        db.run('COMMIT', (err) => {
          if (err) {
            console.error('❌ Error committing transaction:', err);
            db.run('ROLLBACK');
            reject(err);
          } else {
            console.log('✅ Database cleanup completed');
            resolve();
          }
        });
        
      } catch (error) {
        db.run('ROLLBACK');
        reject(error);
      }
    });
  });
};

// Clear all files from uploads directory
const clearUploadsDirectory = async () => {
  try {
    console.log('🗑️  Clearing uploads directory...');
    
    const files = await fs.readdir(uploadsDir);
    let deletedCount = 0;
    
    for (const file of files) {
      try {
        const filePath = path.join(uploadsDir, file);
        const stats = await fs.stat(filePath);
        
        if (stats.isFile()) {
          await fs.unlink(filePath);
          deletedCount++;
          console.log(`🗑️  Deleted file: ${file}`);
        }
      } catch (error) {
        console.error(`❌ Error deleting file ${file}:`, error);
      }
    }
    
    console.log(`✅ Deleted ${deletedCount} files from uploads directory`);
  } catch (error) {
    console.error('❌ Error clearing uploads directory:', error);
  }
};

// Clear all files from temp directory
const clearTempDirectory = async () => {
  try {
    console.log('🗑️  Clearing temp directory...');
    
    const files = await fs.readdir(tempDir);
    let deletedCount = 0;
    
    for (const file of files) {
      try {
        const filePath = path.join(tempDir, file);
        const stats = await fs.stat(filePath);
        
        if (stats.isFile()) {
          await fs.unlink(filePath);
          deletedCount++;
          console.log(`🗑️  Deleted temp file: ${file}`);
        }
      } catch (error) {
        console.error(`❌ Error deleting temp file ${file}:`, error);
      }
    }
    
    console.log(`✅ Deleted ${deletedCount} files from temp directory`);
  } catch (error) {
    console.error('❌ Error clearing temp directory:', error);
  }
};

// Verify demo accounts exist and are properly configured
const verifyDemoAccounts = async () => {
  return new Promise((resolve, reject) => {
    console.log('🔍 Verifying demo accounts...');
    
    const demoAccounts = [
      {
        email: 'admin@veritrustbank.com',
        password: 'admin123',
        full_name: 'Admin User',
        role: 'admin'
      },
      {
        email: 'verifier1@veritrustbank.com',
        password: 'admin123', 
        full_name: 'John Verifier',
        role: 'verifier'
      },
      {
        email: 'customer1@example.com',
        password: 'admin123',
        full_name: 'Alice Customer', 
        role: 'customer'
      },
      {
        email: 'customer@demo.com',
        password: 'admin123',
        full_name: 'Demo Customer',
        role: 'customer'
      }
    ];
    
    let verifiedCount = 0;
    
    demoAccounts.forEach(account => {
      db.get('SELECT * FROM users WHERE email = ?', [account.email], async (err, user) => {
        if (err) {
          console.error(`❌ Error checking ${account.email}:`, err);
        } else if (!user) {
          // Create missing demo account
          const hashedPassword = await bcrypt.hash(account.password, 10);
          const accountId = generateAccountId();
          
          db.run(`
            INSERT INTO users (account_id, email, password, full_name, role, phone, account_status)
            VALUES (?, ?, ?, ?, ?, ?, 'active')
          `, [accountId, account.email, hashedPassword, account.full_name, account.role, '+91-9876543210'], (err) => {
            if (err) {
              console.error(`❌ Error creating ${account.email}:`, err);
            } else {
              console.log(`✅ Created demo account: ${account.email}`);
              verifiedCount++;
            }
          });
        } else {
          console.log(`✅ Demo account exists: ${account.email}`);
          verifiedCount++;
        }
      });
    });
    
    // Wait a bit for async operations to complete
    setTimeout(() => {
      console.log(`✅ Verified ${verifiedCount} demo accounts`);
      resolve();
    }, 1000);
  });
};

// Generate account ID
const generateAccountId = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'VTSB';
  for (let i = 0; i < 10; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Get cleanup statistics
const getCleanupStats = () => {
  return new Promise((resolve, reject) => {
    console.log('📊 Getting cleanup statistics...');
    
    const stats = {};
    
    // Count users
    db.get('SELECT COUNT(*) as count FROM users', (err, row) => {
      if (err) {
        console.error('❌ Error counting users:', err);
      } else {
        stats.users = row.count;
        console.log(`👥 Users remaining: ${stats.users}`);
      }
      
      // Count documents
      db.get('SELECT COUNT(*) as count FROM documents', (err, row) => {
        if (err) {
          console.error('❌ Error counting documents:', err);
        } else {
          stats.documents = row.count;
          console.log(`📄 Documents remaining: ${stats.documents}`);
        }
        
        // Count KYC applications
        db.get('SELECT COUNT(*) as count FROM kyc_applications', (err, row) => {
          if (err) {
            console.error('❌ Error counting KYC applications:', err);
          } else {
            stats.kycApplications = row.count;
            console.log(`📋 KYC Applications remaining: ${stats.kycApplications}`);
          }
          
          // Count audit logs
          db.get('SELECT COUNT(*) as count FROM audit_logs', (err, row) => {
            if (err) {
              console.error('❌ Error counting audit logs:', err);
            } else {
              stats.auditLogs = row.count;
              console.log(`📝 Audit logs remaining: ${stats.auditLogs}`);
            }
            
            resolve(stats);
          });
        });
      });
    });
  });
};

// Main execution
const main = async () => {
  try {
    console.log('🚀 Starting comprehensive data cleanup...');
    
    // Clear database data
    await clearAllData();
    
    // Clear file directories
    await clearUploadsDirectory();
    await clearTempDirectory();
    
    // Verify demo accounts
    await verifyDemoAccounts();
    
    // Get cleanup statistics
    const stats = await getCleanupStats();
    
    console.log('\n🎉 Cleanup completed successfully!');
    console.log('📊 Final Statistics:');
    console.log(`  👥 Users: ${stats.users}`);
    console.log(`  📄 Documents: ${stats.documents}`);
    console.log(`  📋 KYC Applications: ${stats.kycApplications}`);
    console.log(`  📝 Audit Logs: ${stats.auditLogs}`);
    
    console.log('\n✅ Demo accounts preserved:');
    console.log('  - admin@veritrustbank.com (Admin)');
    console.log('  - verifier1@veritrustbank.com (Verifier)');
    console.log('  - customer1@example.com (Customer)');
    console.log('  - customer@demo.com (Demo Customer)');
    
    console.log('\n🔑 All demo accounts use password: admin123');
    
    // Close database connection
    db.close((err) => {
      if (err) {
        console.error('❌ Error closing database:', err);
        process.exit(1);
      }
      console.log('✅ Database connection closed');
      console.log('🎯 Cleanup process completed successfully!');
      process.exit(0);
    });
    
  } catch (error) {
    console.error('❌ Cleanup failed:', error);
    process.exit(1);
  }
};

// Run the cleanup
main(); 