#!/bin/bash

echo "🧹 Starting comprehensive cleanup of unused files..."

# Step 1: Remove system files and caches
echo "🗑️  Removing system files and caches..."
find . -name ".DS_Store" -delete
find . -name "Thumbs.db" -delete
find . -name "*.log" -delete
find . -name "*.tmp" -delete
find . -name "*.cache" -delete
find . -name "*.bak" -delete
find . -name "*.backup" -delete
echo "✅ Removed system files and caches"

# Step 2: Remove backup files
echo "🗑️  Removing backup files..."
rm -f package-lock.json.backup
rm -f *.backup
rm -f */*.backup
echo "✅ Removed backup files"

# Step 3: Remove duplicate files
echo "🗑️  Removing duplicate files..."
if [ -f "clear_demo_data.js" ] && [ -f "backend/clear_demo_data.js" ]; then
    rm clear_demo_data.js
    echo "✅ Removed duplicate clear_demo_data.js"
fi

# Step 4: Remove unused documentation
echo "🗑️  Removing unused documentation..."
rm -f SIZE_REDUCTION_SUMMARY.md
rm -f PROJECT_SIZE_REDUCTION_GUIDE.md
echo "✅ Removed unused documentation"

# Step 5: Clean frontend
echo "🧹 Cleaning frontend..."
cd frontend

# Remove build artifacts
rm -rf build
rm -rf .cache
rm -rf .next
rm -rf dist

# Remove test files
find . -name "*.test.js" -delete
find . -name "*.spec.js" -delete
find . -name "*.test.jsx" -delete
find . -name "*.spec.jsx" -delete

# Remove coverage reports
rm -rf coverage
rm -rf .nyc_output

# Remove IDE files
rm -rf .vscode
rm -rf .idea
rm -f .eslintcache

echo "✅ Frontend cleaned"

cd ..

# Step 6: Clean backend
echo "🧹 Cleaning backend..."
cd backend

# Remove test files
find . -name "*.test.js" -delete
find . -name "*.spec.js" -delete

# Remove coverage reports
rm -rf coverage
rm -rf .nyc_output

# Remove IDE files
rm -rf .vscode
rm -rf .idea
rm -f .eslintcache

# Remove old database files
rm -f *.sqlite
rm -f *.db

echo "✅ Backend cleaned"

cd ..

# Step 7: Clean root directory
echo "🧹 Cleaning root directory..."
rm -rf .vscode
rm -rf .idea
rm -f .eslintcache
rm -f .env.local
rm -f .env.backup

# Remove git artifacts (if not in git repo)
if [ ! -d ".git" ]; then
    rm -f .gitignore
    rm -f .gitattributes
fi

echo "✅ Root directory cleaned"

# Step 8: Remove unused dependencies
echo "🔧 Removing unused dependencies..."

# Backend dependencies cleanup
cd backend
if [ -f "package.json" ]; then
    echo "Analyzing backend dependencies..."
    # Remove dev dependencies if in production mode
    if [ "$NODE_ENV" = "production" ]; then
        npm prune --production
        echo "✅ Removed backend dev dependencies"
    fi
fi
cd ..

# Frontend dependencies cleanup
cd frontend
if [ -f "package.json" ]; then
    echo "Analyzing frontend dependencies..."
    # Remove dev dependencies if in production mode
    if [ "$NODE_ENV" = "production" ]; then
        npm prune --production
        echo "✅ Removed frontend dev dependencies"
    fi
fi
cd ..

# Root dependencies cleanup
if [ -f "package.json" ]; then
    echo "Analyzing root dependencies..."
    # Remove dev dependencies if in production mode
    if [ "$NODE_ENV" = "production" ]; then
        npm prune --production
        echo "✅ Removed root dev dependencies"
    fi
fi

# Step 9: Remove empty directories
echo "🗑️  Removing empty directories..."
find . -type d -empty -delete
echo "✅ Removed empty directories"

# Step 10: Show cleanup results
echo ""
echo "📊 Cleanup completed!"
echo ""

# Show new sizes
echo "Current project structure:"
du -sh * | sort -hr

echo ""
echo "🎯 Files removed:"
echo "  - System files (.DS_Store, Thumbs.db)"
echo "  - Cache files (*.cache, *.tmp)"
echo "  - Backup files (*.backup, *.bak)"
echo "  - Log files (*.log)"
echo "  - Test files (*.test.js, *.spec.js)"
echo "  - Build artifacts (build/, dist/, coverage/)"
echo "  - IDE files (.vscode/, .idea/)"
echo "  - Duplicate files"
echo "  - Unused documentation"
echo ""

# Step 11: Show potential further optimizations
echo "💡 Further optimization recommendations:"
echo "  1. Run 'npm audit fix' to fix security vulnerabilities"
echo "  2. Use 'npm prune --production' before deployment"
echo "  3. Consider using .dockerignore for container builds"
echo "  4. Use .gitignore to prevent committing unnecessary files"
echo "  5. Regular cleanup: run this script monthly"
echo ""

echo "✅ Comprehensive cleanup completed!"
