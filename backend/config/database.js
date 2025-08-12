const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, '../data/veriky.db');
let db;

// Generate 14-digit alphanumeric account ID with VTSB prefix
const generateAccountId = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'VTSB';
  for (let i = 0; i < 10; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Generate KYC application number with KYC prefix
const generateApplicationNumber = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'KYC';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Database transaction wrapper
const runTransaction = async (operations) => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run('BEGIN TRANSACTION');
      
      try {
        const results = operations.map(operation => {
          return new Promise((opResolve, opReject) => {
            db.run(operation.sql, operation.params || [], function(err) {
              if (err) {
                opReject(err);
              } else {
                opResolve({
                  lastID: this.lastID,
                  changes: this.changes,
                  ...operation.result
                });
              }
            });
          });
        });
        
        Promise.all(results)
          .then(results => {
            db.run('COMMIT', (err) => {
              if (err) {
                db.run('ROLLBACK');
                reject(err);
              } else {
                resolve(results);
              }
            });
          })
          .catch(error => {
            db.run('ROLLBACK');
            reject(error);
          });
      } catch (error) {
        db.run('ROLLBACK');
        reject(error);
      }
    });
  });
};

// Enhanced query with better error handling
const query = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
};

// Enhanced single row query
const queryOne = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
};

// Enhanced run query
const run = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) {
        reject(err);
      } else {
        resolve({
          lastID: this.lastID,
          changes: this.changes
        });
      }
    });
  });
};

const initializeDatabase = async () => {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Error opening database:', err);
        reject(err);
      } else {
        console.log('Connected to SQLite database');
        
        // Enable foreign keys
        db.run('PRAGMA foreign_keys = ON');
        
        // Enable WAL mode for better concurrency
        db.run('PRAGMA journal_mode = WAL');
        
        // Set busy timeout
        db.run('PRAGMA busy_timeout = 30000');
        
        createTables()
          .then(() => seedInitialData())
          .then(() => resolve())
          .catch(reject);
      }
    });
  });
};

const createTables = async () => {
  const tables = [
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer', 'verifier', 'admin')),
      phone TEXT,
      password_changed_at DATETIME,
      account_status TEXT DEFAULT 'pending' CHECK(account_status IN ('pending', 'active', 'suspended', 'closed')),
      account_type TEXT DEFAULT 'savings' CHECK(account_type IN ('savings', 'current', 'business')),
      login_attempts INTEGER DEFAULT 0,
      last_login_attempt DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      filename TEXT NOT NULL,
      original_filename TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      mime_type TEXT NOT NULL,
      document_type TEXT NOT NULL CHECK(document_type IN ('pan', 'passport', 'aadhar', 'driving_license', 'bank_statement', 'utility_bill')),
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'processing', 'verified', 'rejected', 'auto_rejected')),
      ocr_data TEXT,
      ai_analysis TEXT,
      restored_path TEXT,
      match_score REAL,
      verifier_id INTEGER,
      verification_notes TEXT,
      auto_rejected BOOLEAN DEFAULT FALSE,
      rejection_reason TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
      FOREIGN KEY (verifier_id) REFERENCES users (id) ON DELETE SET NULL
    )`,
    `CREATE TABLE IF NOT EXISTS kyc_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      application_number TEXT UNIQUE NOT NULL,
      user_id INTEGER NOT NULL,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'draft', 'under_review', 'approved', 'rejected')),
      personal_info TEXT NOT NULL,
      address_info TEXT NOT NULL,
      document_ids TEXT NOT NULL,
      verifier_id INTEGER,
      verification_notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
      FOREIGN KEY (verifier_id) REFERENCES users (id) ON DELETE SET NULL
    )`,
    `CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action TEXT NOT NULL,
      resource_type TEXT DEFAULT 'general',
      details TEXT,
      ip_address TEXT,
      user_agent TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
    )`,
    `CREATE TABLE IF NOT EXISTS verification_activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      verifier_id INTEGER NOT NULL,
      document_id INTEGER,
      kyc_application_id INTEGER,
      action TEXT NOT NULL,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (verifier_id) REFERENCES users (id) ON DELETE CASCADE,
      FOREIGN KEY (document_id) REFERENCES documents (id) ON DELETE CASCADE,
      FOREIGN KEY (kyc_application_id) REFERENCES kyc_applications (id) ON DELETE CASCADE
    )`
  ];

  try {
    for (const table of tables) {
      await run(table);
    }
    
    // Create indexes for better performance
    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)',
      'CREATE INDEX IF NOT EXISTS idx_users_account_id ON users(account_id)',
      'CREATE INDEX IF NOT EXISTS idx_documents_user_id ON documents(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status)',
      'CREATE INDEX IF NOT EXISTS idx_documents_type ON documents(document_type)',
      'CREATE INDEX IF NOT EXISTS idx_kyc_applications_user_id ON kyc_applications(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_kyc_applications_status ON kyc_applications(status)',
      'CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at)',
      'CREATE INDEX IF NOT EXISTS idx_verification_activities_verifier_id ON verification_activities(verifier_id)'
    ];
    
    for (const index of indexes) {
      await run(index);
    }
    
    console.log('✅ All tables and indexes created successfully');
  } catch (error) {
    console.error('Error creating tables:', error);
    throw error;
  }
};

const seedInitialData = async () => {
  const users = [
    {
      account_id: generateAccountId(),
      email: 'admin@veritrustbank.com',
      password: await bcrypt.hash('admin123', 10),
      full_name: 'Admin User',
      role: 'admin',
      phone: '+91-9876543210'
    },
    {
      account_id: generateAccountId(),
      email: 'verifier1@veritrustbank.com',
      password: await bcrypt.hash('admin123', 10),
      full_name: 'John Verifier',
      role: 'verifier',
      phone: '+91-9876543211'
    },
    {
      account_id: generateAccountId(),
      email: 'customer1@example.com',
      password: await bcrypt.hash('admin123', 10),
      full_name: 'Alice Customer',
      role: 'customer',
      phone: '+91-9876543212'
    },
    {
      account_id: generateAccountId(),
      email: 'customer@demo.com',
      password: await bcrypt.hash('admin123', 10),
      full_name: 'Demo Customer',
      role: 'customer',
      phone: '+91-9876543213'
    }
  ];

  try {
    for (const user of users) {
      // Use transaction for user creation
      await runTransaction([
        {
          sql: 'INSERT OR IGNORE INTO users (account_id, email, password, full_name, role, phone) VALUES (?, ?, ?, ?, ?, ?)',
          params: [user.account_id, user.email, user.password, user.full_name, user.role, user.phone]
        },
        {
          sql: 'UPDATE users SET account_id = ? WHERE email = ? AND (account_id IS NULL OR account_id = "")',
          params: [user.account_id, user.email]
        }
      ]);
    }
    console.log('✅ Initial data seeded successfully');
  } catch (error) {
    console.error('Error seeding data:', error);
    throw error;
  }
};

const getDatabase = () => db;

const closeDatabase = () => {
  return new Promise((resolve, reject) => {
    if (db) {
      db.close((err) => {
        if (err) {
          console.error('Error closing database:', err);
          reject(err);
        } else {
          console.log('Database connection closed');
          resolve();
        }
      });
    } else {
      resolve();
    }
  });
};

// Graceful shutdown handler
process.on('SIGINT', async () => {
  console.log('\n🔄 Shutting down gracefully...');
  try {
    await closeDatabase();
    console.log('✅ Database closed successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
});

module.exports = {
  initializeDatabase,
  getDatabase,
  closeDatabase,
  generateAccountId,
  generateApplicationNumber,
  runTransaction,
  query,
  queryOne,
  run
}; 