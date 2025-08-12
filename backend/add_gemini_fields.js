const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'data', 'veriky.db');

const addGeminiFields = async () => {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Error opening database:', err);
        reject(err);
      } else {
        console.log('Connected to database for migration');
        
        // Add new columns to documents table
        const migrations = [
          'ALTER TABLE documents ADD COLUMN gemini_verification TEXT',
          'ALTER TABLE documents ADD COLUMN verification_status TEXT DEFAULT "pending" CHECK(verification_status IN ("pending", "in_progress", "accepted", "rejected", "error"))',
          'ALTER TABLE documents ADD COLUMN confidence_score REAL DEFAULT 0',
          'ALTER TABLE documents ADD COLUMN match_percentage REAL DEFAULT 0'
        ];
        
        let completed = 0;
        
        migrations.forEach((migration, index) => {
          db.run(migration, (err) => {
            if (err) {
              // Column might already exist, which is fine
              console.log(`Migration ${index + 1} completed (or already exists):`, migration);
            } else {
              console.log(`Migration ${index + 1} completed:`, migration);
            }
            
            completed++;
            if (completed === migrations.length) {
              console.log('All Gemini fields migration completed successfully');
              db.close();
              resolve();
            }
          });
        });
      }
    });
  });
};

// Run migration
addGeminiFields()
  .then(() => {
    console.log('✅ Gemini fields migration completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  });
