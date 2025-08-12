const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'data/veriky.db');

console.log('🔧 Starting database schema fix...');

// Connect to database
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ Error opening database:', err);
    process.exit(1);
  }
  console.log('✅ Connected to database');
});

// Fix audit_logs table schema
const fixAuditLogsTable = () => {
  return new Promise((resolve, reject) => {
    // Check if resource_type column exists
    db.get("PRAGMA table_info(audit_logs)", (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      
      db.all("PRAGMA table_info(audit_logs)", (err, columns) => {
        if (err) {
          reject(err);
          return;
        }
        
        const hasResourceType = columns.some(col => col.name === 'resource_type');
        
        if (!hasResourceType) {
          console.log('📝 Adding resource_type column to audit_logs table...');
          
          // Add the resource_type column
          db.run(`
            ALTER TABLE audit_logs 
            ADD COLUMN resource_type TEXT DEFAULT 'general'
          `, (err) => {
            if (err) {
              console.error('❌ Error adding resource_type column:', err);
              reject(err);
            } else {
              console.log('✅ Successfully added resource_type column');
              resolve();
            }
          });
        } else {
          console.log('✅ resource_type column already exists');
          resolve();
        }
      });
    });
  });
};

// Update existing records to have resource_type
const updateExistingRecords = () => {
  return new Promise((resolve, reject) => {
    console.log('🔄 Updating existing audit log records...');
    
    // Update ERROR records
    db.run(`
      UPDATE audit_logs 
      SET resource_type = 'api_error' 
      WHERE action = 'ERROR' AND (resource_type IS NULL OR resource_type = 'general')
    `, (err) => {
      if (err) {
        console.error('❌ Error updating ERROR records:', err);
        reject(err);
      } else {
        console.log('✅ Updated ERROR records');
        
        // Update CLEANUP records
        db.run(`
          UPDATE audit_logs 
          SET resource_type = 'system_maintenance' 
          WHERE action = 'CLEANUP' AND (resource_type IS NULL OR resource_type = 'general')
        `, (err) => {
          if (err) {
            console.error('❌ Error updating CLEANUP records:', err);
            reject(err);
          } else {
            console.log('✅ Updated CLEANUP records');
            resolve();
          }
        });
      }
    });
  });
};

// Verify the fix
const verifyFix = () => {
  return new Promise((resolve, reject) => {
    console.log('🔍 Verifying database schema...');
    
    db.all("PRAGMA table_info(audit_logs)", (err, columns) => {
      if (err) {
        reject(err);
        return;
      }
      
      console.log('📋 Current audit_logs table structure:');
      columns.forEach(col => {
        console.log(`  - ${col.name}: ${col.type}${col.notnull ? ' NOT NULL' : ''}${col.dflt_value ? ` DEFAULT ${col.dflt_value}` : ''}`);
      });
      
      // Check record count
      db.get("SELECT COUNT(*) as count FROM audit_logs", (err, row) => {
        if (err) {
          reject(err);
        } else {
          console.log(`📊 Total audit log records: ${row.count}`);
          resolve();
        }
      });
    });
  });
};

// Main execution
const main = async () => {
  try {
    await fixAuditLogsTable();
    await updateExistingRecords();
    await verifyFix();
    
    console.log('🎉 Database schema fix completed successfully!');
    
    // Close database connection
    db.close((err) => {
      if (err) {
        console.error('❌ Error closing database:', err);
        process.exit(1);
      }
      console.log('✅ Database connection closed');
      process.exit(0);
    });
    
  } catch (error) {
    console.error('❌ Database schema fix failed:', error);
    process.exit(1);
  }
};

// Run the fix
main(); 