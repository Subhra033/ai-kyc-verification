#!/bin/bash

# VeriKYC AI - Version 3.0.0 Release Script
# This script helps prepare and upload version 3.0.0 to GitHub

echo "🚀 VeriKYC AI - Version 3.0.0 Release Script"
echo "=============================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_header() {
    echo -e "${BLUE}[HEADER]${NC} $1"
}

# Check if git is installed
if ! command -v git &> /dev/null; then
    print_error "Git is not installed. Please install Git first."
    exit 1
fi

# Check if we're in a git repository
if ! git rev-parse --git-dir > /dev/null 2>&1; then
    print_error "Not in a git repository. Please run this script from the project root."
    exit 1
fi

print_header "Step 1: Checking current status"
print_status "Checking git status..."

# Check if there are uncommitted changes
if ! git diff-index --quiet HEAD --; then
    print_warning "You have uncommitted changes. Please commit or stash them first."
    echo "Uncommitted files:"
    git status --porcelain
    echo ""
    read -p "Do you want to continue anyway? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_error "Release cancelled."
        exit 1
    fi
fi

print_header "Step 2: Updating version numbers"
print_status "Version numbers have been updated to 3.0.0 in package.json files"

print_header "Step 3: Building the application"
print_status "Building frontend for production..."

# Build the frontend
if npm run build; then
    print_status "Frontend build successful!"
else
    print_error "Frontend build failed. Please fix the build issues first."
    exit 1
fi

print_header "Step 4: Running tests"
print_status "Running tests..."

# Run tests
if npm test; then
    print_status "Tests passed!"
else
    print_warning "Some tests failed. Please review the test results."
    read -p "Do you want to continue with the release? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_error "Release cancelled due to test failures."
        exit 1
    fi
fi

print_header "Step 5: Creating release commit"
print_status "Creating release commit..."

# Add all changes
git add .

# Create release commit
if git commit -m "Release v3.0.0 - Enhanced UI/UX with Dark Mode & Confirmation Popups

🚀 Major Features:
- Dark Mode Support across all components
- Confirmation popups for approve/reject actions
- Background images for enhanced visual appeal
- Improved document preview with zoom controls
- Enhanced text visibility in dark mode

🎨 UI/UX Improvements:
- Complete redesign with modern interface
- Better accessibility and responsive design
- Professional gradient backgrounds
- Enhanced loading states and feedback

🔧 Technical Improvements:
- Fixed JSX syntax and structure issues
- Improved API endpoint alignment
- Enhanced error handling and validation
- Better state management and performance

📚 Documentation:
- Updated README with v3.0 features
- Comprehensive deployment guide
- Enhanced API documentation
- Improved changelog and versioning

Version 3.0.0 - Ready for production deployment!"; then
    print_status "Release commit created successfully!"
else
    print_error "Failed to create release commit."
    exit 1
fi

print_header "Step 6: Creating version tag"
print_status "Creating git tag v3.0.0..."

# Create and push tag
if git tag -a v3.0.0 -m "Version 3.0.0 - Enhanced UI/UX with Dark Mode & Confirmation Popups"; then
    print_status "Version tag v3.0.0 created successfully!"
else
    print_error "Failed to create version tag."
    exit 1
fi

print_header "Step 7: Pushing to GitHub"
print_status "Pushing changes and tag to GitHub..."

# Push changes
if git push origin main; then
    print_status "Changes pushed to GitHub successfully!"
else
    print_error "Failed to push changes to GitHub."
    print_warning "Please check your git remote configuration and try again."
    exit 1
fi

# Push tag
if git push origin v3.0.0; then
    print_status "Version tag pushed to GitHub successfully!"
else
    print_error "Failed to push version tag to GitHub."
    print_warning "Please check your git remote configuration and try again."
    exit 1
fi

print_header "Step 8: Creating GitHub Release"
echo ""
print_status "Now you need to create a GitHub Release manually:"
echo ""
echo "1. Go to your GitHub repository: https://github.com/yourusername/veriky-ai"
echo "2. Click on 'Releases' in the right sidebar"
echo "3. Click 'Create a new release'"
echo "4. Select the tag 'v3.0.0'"
echo "5. Set the release title to: 'VeriKYC AI v3.0.0 - Enhanced UI/UX'"
echo "6. Copy the content from CHANGELOG.md for the release description"
echo "7. Check 'This is a pre-release' if this is a beta version"
echo "8. Click 'Publish release'"
echo ""

print_header "Step 9: Deployment Options"
echo ""
print_status "Your application is ready for deployment. Choose your deployment method:"
echo ""
echo "🌐 Cloud Deployment Options:"
echo "  • Heroku: See DEPLOYMENT.md for instructions"
echo "  • AWS EC2: See DEPLOYMENT.md for instructions"
echo "  • DigitalOcean: See DEPLOYMENT.md for instructions"
echo "  • Railway: See DEPLOYMENT.md for instructions"
echo ""
echo "🐳 Docker Deployment:"
echo "  • docker-compose up -d"
echo "  • See DEPLOYMENT.md for detailed instructions"
echo ""
echo "📦 Local Production:"
echo "  • npm start"
echo "  • Application will be available at http://localhost:5001"
echo ""

print_header "Step 10: Post-Release Checklist"
echo ""
print_status "After creating the GitHub release, please:"
echo ""
echo "✅ Update the repository description on GitHub"
echo "✅ Add topics/tags to the repository"
echo "✅ Update the repository URL in package.json files"
echo "✅ Test the deployed application"
echo "✅ Share the release on social media"
echo "✅ Update any external documentation"
echo ""

print_header "🎉 Release Complete!"
echo ""
print_status "Version 3.0.0 has been successfully prepared and pushed to GitHub!"
print_status "Don't forget to create the GitHub Release manually."
echo ""
print_status "Thank you for using VeriKYC AI! 🚀"
echo ""

# Optional: Open GitHub in browser
read -p "Do you want to open GitHub in your browser? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    if command -v open &> /dev/null; then
        open "https://github.com/yourusername/veriky-ai/releases"
    elif command -v xdg-open &> /dev/null; then
        xdg-open "https://github.com/yourusername/veriky-ai/releases"
    else
        print_warning "Could not open browser automatically. Please visit:"
        echo "https://github.com/yourusername/veriky-ai/releases"
    fi
fi

echo ""
print_status "Release script completed successfully! 🎉" 