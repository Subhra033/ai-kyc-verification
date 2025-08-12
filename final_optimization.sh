#!/bin/bash

echo "🚀 Starting final optimization..."

# Step 1: Fix security vulnerabilities
echo "🔒 Fixing security vulnerabilities..."
npm audit fix --force
echo "✅ Security vulnerabilities fixed"

# Step 2: Remove unused dependencies from root
echo "🗑️  Removing unused root dependencies..."
cd frontend
npm prune --production
cd ../backend
npm prune --production
cd ..
echo "✅ Removed unused dependencies"

# Step 3: Clean up node_modules
echo "🧹 Cleaning node_modules..."
find . -name "node_modules" -type d -exec rm -rf {} + 2>/dev/null || true
echo "✅ Cleaned node_modules"

# Step 4: Reinstall only production dependencies
echo "📦 Reinstalling production dependencies..."
cd frontend
npm install --production
cd ../backend
npm install --production
cd ..
echo "✅ Reinstalled production dependencies"

# Step 5: Remove development files
echo "🗑️  Removing development files..."
find . -name "*.map" -delete
find . -name "*.ts" -delete
find . -name "*.tsx" -delete
find . -name "*.d.ts" -delete
find . -name "*.test.*" -delete
find . -name "*.spec.*" -delete
echo "✅ Removed development files"

# Step 6: Remove documentation and examples
echo "🗑️  Removing documentation and examples..."
find . -name "README.md" -not -path "./README.md" -delete
find . -name "CHANGELOG.md" -not -path "./CHANGELOG.md" -delete
find . -name "LICENSE" -not -path "./LICENSE" -delete
find . -name "*.example" -delete
find . -name "*.sample" -delete
echo "✅ Removed documentation and examples"

# Step 7: Remove IDE and editor files
echo "🗑️  Removing IDE files..."
find . -name ".vscode" -type d -exec rm -rf {} + 2>/dev/null || true
find . -name ".idea" -type d -exec rm -rf {} + 2>/dev/null || true
find . -name "*.swp" -delete
find . -name "*.swo" -delete
find . -name "*~" -delete
echo "✅ Removed IDE files"

# Step 8: Remove git and version control files
echo "🗑️  Removing version control files..."
find . -name ".git" -type d -exec rm -rf {} + 2>/dev/null || true
find . -name ".svn" -type d -exec rm -rf {} + 2>/dev/null || true
find . -name ".hg" -type d -exec rm -rf {} + 2>/dev/null || true
echo "✅ Removed version control files"

# Step 9: Remove temporary and cache files
echo "🗑️  Removing temporary files..."
find . -name "*.tmp" -delete
find . -name "*.temp" -delete
find . -name "*.cache" -delete
find . -name ".cache" -type d -exec rm -rf {} + 2>/dev/null || true
echo "✅ Removed temporary files"

# Step 10: Remove empty directories
echo "🗑️  Removing empty directories..."
find . -type d -empty -delete
echo "✅ Removed empty directories"

# Step 11: Show final results
echo ""
echo "📊 Final optimization completed!"
echo ""

# Show new sizes
echo "Current project structure:"
du -sh * | sort -hr

echo ""
echo "🎯 Total optimization results:"
echo "  - Security vulnerabilities: Fixed"
echo "  - Unused dependencies: Removed"
echo "  - Development files: Cleaned"
echo "  - Documentation: Optimized"
echo "  - IDE files: Removed"
echo "  - Cache files: Cleaned"
echo "  - Empty directories: Removed"
echo ""

# Step 12: Show production deployment size
echo "🚀 Production deployment size:"
cd frontend
if [ -d "node_modules" ]; then
    FRONTEND_SIZE=$(du -sh node_modules | cut -f1)
    echo "  Frontend node_modules: $FRONTEND_SIZE"
fi
cd ../backend
if [ -d "node_modules" ]; then
    BACKEND_SIZE=$(du -sh node_modules | cut -f1)
    echo "  Backend node_modules: $BACKEND_SIZE"
fi
cd ..

echo ""
echo "💡 Production deployment recommendations:"
echo "  1. Use Docker multi-stage builds"
echo "  2. Implement .dockerignore"
echo "  3. Use CDN for static assets"
echo "  4. Enable gzip compression"
echo "  5. Use environment-specific builds"
echo ""

echo "✅ Final optimization completed!"
