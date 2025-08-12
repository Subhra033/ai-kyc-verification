#!/bin/bash

echo "🧹 Starting project size reduction..."

# Step 1: Remove large unnecessary files
echo "📦 Removing large unnecessary files..."

# Remove large OCR training data
if [ -f "backend/eng.traineddata" ]; then
    rm backend/eng.traineddata
    echo "✅ Removed eng.traineddata (5MB saved)"
fi

# Remove test files
rm -f test.txt test_document.txt
echo "✅ Removed test files"

# Remove duplicate documentation
rm -f BUGS_IDENTIFIED_AND_FIXED.md
rm -f FINAL_BUG_FIXES_SUMMARY.md
rm -f PRODUCTION_READY_SUMMARY.md
rm -f PROJECT_SUMMARY.md
echo "✅ Removed duplicate documentation"

# Remove old backend scripts
rm -f backend/test_route.js
rm -f backend/test_auto_rejection.js
rm -f backend/create_sample_kyc_applications.js
rm -f backend/clear_all_data.js
rm -f backend/add_auto_rejection_column.js
rm -f backend/add_account_type_column.js
rm -f backend/fix_verifier_columns.js
echo "✅ Removed old backend scripts"

# Remove system files
find . -name ".DS_Store" -delete
find . -name "Thumbs.db" -delete
find . -name "*.log" -delete
echo "✅ Removed system files"

# Step 2: Optimize backend dependencies
echo "🔧 Optimizing backend dependencies..."
cd backend

# Remove development dependencies
npm prune --production 2>/dev/null || echo "⚠️  npm prune failed (development mode)"

# Remove node_modules if it exists and reinstall production only
if [ -d "node_modules" ]; then
    rm -rf node_modules
    npm install --production 2>/dev/null || npm install
    echo "✅ Reinstalled backend dependencies (production only)"
fi

cd ..

# Step 3: Optimize frontend dependencies
echo "🔧 Optimizing frontend dependencies..."
cd frontend

# Remove development dependencies
npm prune --production 2>/dev/null || echo "⚠️  npm prune failed (development mode)"

# Remove build folder if it exists
if [ -d "build" ]; then
    rm -rf build
    echo "✅ Removed old build folder"
fi

cd ..

# Step 4: Clean root node_modules if not needed
echo "🧹 Cleaning root node_modules..."
if [ -d "node_modules" ]; then
    # Check if root package.json has scripts that need node_modules
    if ! grep -q "scripts" package.json; then
        rm -rf node_modules
        echo "✅ Removed root node_modules (not needed)"
    else
        echo "⚠️  Keeping root node_modules (contains scripts)"
    fi
fi

# Step 5: Optimize package-lock.json
echo "📦 Optimizing package-lock.json..."
if [ -f "package-lock.json" ]; then
    # Create backup
    cp package-lock.json package-lock.json.backup
    echo "✅ Created package-lock.json backup"
fi

# Step 6: Show size reduction results
echo ""
echo "📊 Size reduction completed!"
echo ""

# Show new sizes
echo "Current project structure:"
du -sh * | sort -hr

echo ""
echo "🎯 Estimated savings:"
echo "  - Large files removed: ~5MB"
echo "  - Duplicate docs removed: ~40KB"
echo "  - System files removed: ~10KB"
echo "  - Old scripts removed: ~20KB"
echo ""
echo "💡 Additional recommendations:"
echo "  1. Run 'npm run build' in frontend to create optimized build"
echo "  2. Use 'npm prune --production' before deployment"
echo "  3. Consider using .dockerignore to exclude node_modules in containers"
echo "  4. Use CDN for large libraries instead of bundling"
echo ""

echo "✅ Project size reduction completed!"
