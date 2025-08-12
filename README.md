# VeriKYC AI - Version 3.0.0 🚀

**Advanced AI-Powered KYC Document Verification System**

[![Version](https://img.shields.io/badge/version-3.0.0-blue.svg)](https://github.com/yourusername/veriky-ai/releases)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/react-18.2.0-blue.svg)](https://reactjs.org/)

## 🌟 What's New in Version 3.0

### ✨ Major Enhancements
- **🎨 Dark Mode Support**: Complete dark mode implementation across all components
- **🛡️ Confirmation Popups**: Prevent accidental approve/reject actions with confirmation dialogs
- **🖼️ Background Images**: Professional royalty-free images for enhanced visual appeal
- **📱 Enhanced UI/UX**: Complete redesign with improved usability and accessibility
- **🔍 Better Document Preview**: Enhanced document viewer with zoom controls and better visibility

### 🚀 Key Features
- **AI-Powered OCR**: Advanced document text extraction using Tesseract.js
- **Multi-format Support**: PDF, JPG, PNG document upload and processing
- **Real-time Verification**: Live document processing with progress indicators
- **Role-based Access**: Customer and verifier roles with proper permissions
- **Comprehensive Dashboard**: Detailed analytics and statistics
- **Email Notifications**: Automated status change alerts

## 📋 Table of Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Technology Stack](#technology-stack)
- [Installation](#installation)
- [Usage](#usage)
- [API Documentation](#api-documentation)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [License](#license)

## ✨ Features

### 🔐 Authentication & Security
- JWT-based authentication system
- Role-based access control (Customer/Verifier)
- Secure document upload and storage
- Input validation and sanitization
- Rate limiting and security headers

### 📄 Document Management
- Multi-format document upload (PDF, JPG, PNG)
- AI-powered OCR text extraction
- Document preview and zoom controls
- Download and verification capabilities
- Batch processing support

### 🤖 AI & OCR Processing
- Tesseract.js integration for text extraction
- Confidence scoring for extracted text
- Match score threshold configuration
- Automated document classification
- Error handling and retry mechanisms

### 📊 Dashboard & Analytics
- Real-time statistics and metrics
- Document processing status tracking
- User activity monitoring
- Performance analytics
- Export capabilities

### 🎨 User Interface
- **Dark/Light Mode**: Toggle between themes
- **Responsive Design**: Mobile-first approach
- **Modern UI**: Clean, professional interface
- **Accessibility**: WCAG compliant design
- **Loading States**: Smooth user feedback

## 📸 Screenshots

### Dark Mode Interface
![Dark Mode Dashboard](screenshots/dark-mode-dashboard.png)

### Document Verification
![Document Verification](screenshots/document-verification.png)

### KYC Applications Review
![KYC Applications](screenshots/kyc-applications.png)

## 🛠️ Technology Stack

### Frontend
- **React 18.2.0**: Modern React with hooks
- **Tailwind CSS 3.3.5**: Utility-first CSS framework
- **Radix UI**: Accessible component primitives
- **Lucide React**: Beautiful icons
- **Zustand**: Lightweight state management
- **Axios**: HTTP client for API calls

### Backend
- **Node.js 18+**: JavaScript runtime
- **Express.js 4.18.2**: Web framework
- **SQLite3**: Lightweight database
- **Tesseract.js**: OCR processing
- **Multer**: File upload handling
- **JWT**: Authentication tokens

### Development Tools
- **Concurrently**: Run multiple commands
- **Nodemon**: Development server
- **ESLint**: Code linting
- **PostCSS**: CSS processing

## 🚀 Installation

### Prerequisites
- Node.js 18.0.0 or higher
- npm 8.0.0 or higher
- Git

### Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/veriky-ai.git
   cd veriky-ai
   ```

2. **Install dependencies**
   ```bash
   npm run install:all
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Initialize database**
   ```bash
   cd backend
   npm run migrate
   ```

5. **Start development servers**
   ```bash
   npm run dev
   ```

### Environment Variables

Create a `.env` file in the root directory:

```env
# Server Configuration
PORT=5001
NODE_ENV=development

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key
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
```

## 📖 Usage

### For Customers

1. **Register/Login**: Create an account or sign in
2. **Complete KYC**: Fill out the KYC application form
3. **Upload Documents**: Upload required documents (PAN, Aadhar, etc.)
4. **Track Progress**: Monitor verification status in dashboard
5. **Receive Updates**: Get email notifications on status changes

### For Verifiers

1. **Login**: Access verifier dashboard
2. **Review Applications**: View pending KYC applications
3. **Verify Documents**: Review uploaded documents with AI assistance
4. **Make Decisions**: Approve or reject with detailed notes
5. **Monitor Statistics**: Track verification metrics and performance

### Demo Accounts

**Customer Account:**
- Email: `customer@demo.com`
- Password: `demo123`

**Verifier Account:**
- Email: `verifier1@veritrustbank.com`
- Password: `admin123`

**Admin Account:**
- Email: `admin@veritrustbank.com`
- Password: `admin123`

## 🔌 API Documentation

### Authentication Endpoints

```http
POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout
GET /api/auth/profile
```

### KYC Endpoints

```http
POST /api/kyc/apply
GET /api/kyc/status
GET /api/kyc/applications
PUT /api/kyc/applications/:id
```

### Document Endpoints

```http
POST /api/documents/upload
GET /api/documents/:id
GET /api/documents/:id/download
GET /api/documents/:id/view
```

### Verifier Endpoints

```http
GET /api/verifier/dashboard
GET /api/verifier/pending-documents
POST /api/verifier/documents/:id/verify
GET /api/verifier/kyc-applications
```

For detailed API documentation, see [API.md](docs/API.md)

## 🚀 Deployment

### Production Build

1. **Build the application**
   ```bash
   npm run build
   ```

2. **Start production server**
   ```bash
   npm start
   ```

### Docker Deployment

1. **Build Docker image**
   ```bash
   docker build -t veriky-ai .
   ```

2. **Run container**
   ```bash
   docker run -p 5001:5001 veriky-ai
   ```

### Environment-Specific Configuration

- **Development**: `npm run dev`
- **Production**: `npm start`
- **Testing**: `npm test`

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

### Development Setup

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes
4. Run tests: `npm test`
5. Commit changes: `git commit -m 'Add amazing feature'`
6. Push to branch: `git push origin feature/amazing-feature`
7. Open a Pull Request

### Code Style

- Follow ESLint configuration
- Use Prettier for code formatting
- Write meaningful commit messages
- Add tests for new features

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Tesseract.js**: For OCR capabilities
- **Tailwind CSS**: For styling framework
- **Radix UI**: For accessible components
- **Lucide**: For beautiful icons
- **Express.js**: For backend framework

## 📞 Support

- **Documentation**: [Wiki](https://github.com/yourusername/veriky-ai/wiki)
- **Issues**: [GitHub Issues](https://github.com/yourusername/veriky-ai/issues)
- **Discussions**: [GitHub Discussions](https://github.com/yourusername/veriky-ai/discussions)
- **Email**: support@veritrustbank.com

---

**Made with ❤️ by VeriTrust Bank Team**

*Version 3.0.0 - Enhanced UI/UX with Dark Mode & Confirmation Popups* 