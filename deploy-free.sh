#!/bin/bash

# 🆓 VeriKYC AI - Free Deployment Script
# This script helps you prepare your app for free deployment

echo "🚀 VeriKYC AI - Free Deployment Setup"
echo "======================================"

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: Please run this script from the project root directory"
    exit 1
fi

echo "📋 Step 1: Checking current status..."
git status

echo ""
echo "📦 Step 2: Building the application..."
npm run build

if [ $? -eq 0 ]; then
    echo "✅ Build successful!"
else
    echo "❌ Build failed. Please fix the errors and try again."
    exit 1
fi

echo ""
echo "🔧 Step 3: Creating deployment configuration..."

# Create .env.example if it doesn't exist
if [ ! -f ".env.example" ]; then
    cat > .env.example << EOF
# Server Configuration
PORT=5001
NODE_ENV=production

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_EXPIRES_IN=24h

# Database Configuration
DB_PATH=./data/veriky.db

# File Upload Configuration
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=10485760

# Email Configuration (Optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
EOF
    echo "✅ Created .env.example"
fi

echo ""
echo "🎯 Step 4: Free Deployment Options"
echo "=================================="
echo ""
echo "1. 🚀 Render.com (Recommended - Easiest)"
echo "   - Go to: https://render.com"
echo "   - Sign up with GitHub"
echo "   - Click 'New Web Service'"
echo "   - Connect your repo: https://github.com/Subhra033/veriky-ai-kyc"
echo "   - Build Command: npm run install:all && npm run build"
echo "   - Start Command: npm start"
echo ""
echo "2. 🚂 Railway.app (Great Alternative)"
echo "   - Go to: https://railway.app"
echo "   - Sign up with GitHub"
echo "   - Click 'New Project' → 'Deploy from GitHub repo'"
echo "   - Select your repository"
echo ""
echo "3. 🌐 Vercel (Frontend) + Railway (Backend)"
echo "   - Deploy backend on Railway"
echo "   - Deploy frontend on Vercel"
echo "   - Connect them with environment variables"
echo ""
echo "4. 🎨 Netlify (Frontend) + Railway (Backend)"
echo "   - Deploy backend on Railway"
echo "   - Deploy frontend on Netlify"
echo "   - Connect them with environment variables"
echo ""
echo "5. 📄 GitHub Pages (Frontend) + Railway (Backend)"
echo "   - Deploy backend on Railway"
echo "   - Deploy frontend on GitHub Pages"
echo "   - Connect them with environment variables"
echo ""

echo "📚 Step 5: Environment Variables to Set"
echo "======================================="
echo ""
echo "For all platforms, set these environment variables:"
echo ""
echo "NODE_ENV=production"
echo "PORT=10000 (or 3000 for Railway)"
echo "JWT_SECRET=your-super-secret-jwt-key-change-this"
echo "JWT_EXPIRES_IN=24h"
echo "DB_PATH=./data/veriky.db"
echo "UPLOAD_PATH=./uploads"
echo "MAX_FILE_SIZE=10485760"
echo ""

echo "🔗 Step 6: Your Repository"
echo "=========================="
echo ""
echo "GitHub Repository: https://github.com/Subhra033/veriky-ai-kyc"
echo "Current Version: 3.0.0"
echo ""

echo "📖 Step 7: Documentation"
echo "========================"
echo ""
echo "📄 Free Deployment Guide: FREE_DEPLOYMENT.md"
echo "📄 Full Deployment Guide: DEPLOYMENT.md"
echo "📄 Project README: README.md"
echo "📄 Changelog: CHANGELOG.md"
echo ""

echo "🎯 Quick Start - Render.com (Recommended)"
echo "=========================================="
echo ""
echo "1. Go to https://render.com"
echo "2. Sign up with GitHub"
echo "3. Click 'New Web Service'"
echo "4. Connect your repository"
echo "5. Add environment variables"
echo "6. Deploy!"
echo ""
echo "Your app will be live in 5 minutes! 🚀"
echo ""
echo "✅ Setup complete! Choose your deployment platform above."
echo ""
echo "💡 Tip: Render.com is the easiest option for a complete deployment!" 