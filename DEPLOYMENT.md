# Deployment Guide - VeriKYC AI v3.0.0

This guide provides comprehensive instructions for deploying the VeriKYC AI system in various environments.

## 🚀 Quick Deployment

### Prerequisites
- Node.js 18.0.0 or higher
- npm 8.0.0 or higher
- Git
- SQLite (included with Node.js)

### 1. Clone and Setup

```bash
# Clone the repository
git clone https://github.com/yourusername/veriky-ai.git
cd veriky-ai

# Install all dependencies
npm run install:all

# Copy environment file
cp .env.example .env
```

### 2. Configure Environment

Edit `.env` file with your configuration:

```env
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
```

### 3. Initialize Database

```bash
cd backend
npm run migrate
cd ..
```

### 4. Build and Start

```bash
# Build frontend for production
npm run build

# Start production server
npm start
```

The application will be available at `http://localhost:5001`

## 🐳 Docker Deployment

### Using Docker Compose (Recommended)

1. **Create docker-compose.yml**

```yaml
version: '3.8'

services:
  veriky-ai:
    build: .
    ports:
      - "5001:5001"
    environment:
      - NODE_ENV=production
      - PORT=5001
      - JWT_SECRET=your-super-secret-jwt-key
      - JWT_EXPIRES_IN=24h
      - DB_PATH=./data/veriky.db
      - UPLOAD_PATH=./uploads
      - MAX_FILE_SIZE=10485760
    volumes:
      - ./data:/app/data
      - ./uploads:/app/uploads
    restart: unless-stopped
```

2. **Build and Run**

```bash
# Build and start services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Using Docker Directly

1. **Build Image**

```bash
docker build -t veriky-ai:3.0.0 .
```

2. **Run Container**

```bash
docker run -d \
  --name veriky-ai \
  -p 5001:5001 \
  -v $(pwd)/data:/app/data \
  -v $(pwd)/uploads:/app/uploads \
  -e NODE_ENV=production \
  -e JWT_SECRET=your-super-secret-jwt-key \
  veriky-ai:3.0.0
```

## ☁️ Cloud Deployment

### Heroku Deployment

1. **Create Heroku App**

```bash
# Install Heroku CLI
npm install -g heroku

# Login to Heroku
heroku login

# Create app
heroku create your-veriky-app

# Add buildpack
heroku buildpacks:set heroku/nodejs
```

2. **Configure Environment Variables**

```bash
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=your-super-secret-jwt-key
heroku config:set JWT_EXPIRES_IN=24h
heroku config:set DB_PATH=./data/veriky.db
heroku config:set UPLOAD_PATH=./uploads
heroku config:set MAX_FILE_SIZE=10485760
```

3. **Deploy**

```bash
git add .
git commit -m "Deploy to Heroku"
git push heroku main
```

### AWS EC2 Deployment

1. **Launch EC2 Instance**

```bash
# Connect to your EC2 instance
ssh -i your-key.pem ubuntu@your-ec2-ip
```

2. **Install Dependencies**

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2
sudo npm install -g pm2
```

3. **Deploy Application**

```bash
# Clone repository
git clone https://github.com/yourusername/veriky-ai.git
cd veriky-ai

# Install dependencies
npm run install:all

# Configure environment
cp .env.example .env
# Edit .env with your configuration

# Initialize database
cd backend && npm run migrate && cd ..

# Build frontend
npm run build

# Start with PM2
pm2 start backend/server.js --name "veriky-ai"
pm2 startup
pm2 save
```

### DigitalOcean App Platform

1. **Create App**

- Go to DigitalOcean App Platform
- Connect your GitHub repository
- Select the main branch

2. **Configure Build Settings**

```yaml
# Build Command
npm run build

# Run Command
npm start

# Environment Variables
NODE_ENV=production
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=24h
DB_PATH=./data/veriky.db
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=10485760
```

## 🔧 Production Configuration

### Security Best Practices

1. **Environment Variables**
   - Use strong, unique JWT secrets
   - Never commit `.env` files to version control
   - Use different secrets for different environments

2. **HTTPS Configuration**
   - Enable HTTPS in production
   - Use SSL certificates (Let's Encrypt for free certificates)
   - Configure secure headers

3. **Database Security**
   - Use strong database passwords
   - Enable database encryption
   - Regular backups

### Performance Optimization

1. **Node.js Configuration**
   ```bash
   # Set Node.js to production mode
   export NODE_ENV=production
   
   # Increase memory limit if needed
   node --max-old-space-size=4096 server.js
   ```

2. **PM2 Configuration**
   ```javascript
   // ecosystem.config.js
   module.exports = {
     apps: [{
       name: 'veriky-ai',
       script: 'backend/server.js',
       instances: 'max',
       exec_mode: 'cluster',
       env: {
         NODE_ENV: 'production',
         PORT: 5001
       }
     }]
   }
   ```

3. **Nginx Configuration**
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;
       
       location / {
           proxy_pass http://localhost:5001;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

## 📊 Monitoring and Logging

### Application Monitoring

1. **PM2 Monitoring**
   ```bash
   # Monitor application
   pm2 monit
   
   # View logs
   pm2 logs veriky-ai
   
   # Restart application
   pm2 restart veriky-ai
   ```

2. **Health Check Endpoint**
   ```javascript
   // Add to your Express app
   app.get('/health', (req, res) => {
     res.status(200).json({
       status: 'OK',
       timestamp: new Date().toISOString(),
       uptime: process.uptime()
     });
   });
   ```

### Log Management

1. **Log Rotation**
   ```bash
   # Install logrotate
   sudo apt-get install logrotate

   # Configure log rotation
   sudo nano /etc/logrotate.d/veriky-ai
   ```

2. **Log Configuration**
   ```
   /var/log/veriky-ai/*.log {
       daily
       missingok
       rotate 52
       compress
       delaycompress
       notifempty
       create 644 root root
   }
   ```

## 🔄 CI/CD Pipeline

### GitHub Actions

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v2
    
    - name: Setup Node.js
      uses: actions/setup-node@v2
      with:
        node-version: '18'
        
    - name: Install dependencies
      run: npm run install:all
      
    - name: Run tests
      run: npm test
      
    - name: Build application
      run: npm run build
      
    - name: Deploy to server
      uses: appleboy/ssh-action@v0.1.5
      with:
        host: ${{ secrets.HOST }}
        username: ${{ secrets.USERNAME }}
        key: ${{ secrets.KEY }}
        script: |
          cd /var/www/veriky-ai
          git pull origin main
          npm run install:all
          npm run build
          pm2 restart veriky-ai
```

## 🚨 Troubleshooting

### Common Issues

1. **Port Already in Use**
   ```bash
   # Find process using port
   lsof -i :5001
   
   # Kill process
   kill -9 <PID>
   ```

2. **Database Connection Issues**
   ```bash
   # Check database file permissions
   ls -la data/
   
   # Fix permissions
   chmod 755 data/
   chmod 644 data/veriky.db
   ```

3. **Memory Issues**
   ```bash
   # Check memory usage
   free -h
   
   # Increase swap space if needed
   sudo fallocate -l 2G /swapfile
   sudo chmod 600 /swapfile
   sudo mkswap /swapfile
   sudo swapon /swapfile
   ```

### Performance Issues

1. **High CPU Usage**
   - Check for memory leaks
   - Optimize database queries
   - Use PM2 clustering

2. **Slow Response Times**
   - Enable compression
   - Use CDN for static assets
   - Optimize images

3. **Database Performance**
   - Add database indexes
   - Optimize queries
   - Consider database migration

## 📞 Support

For deployment issues and support:

- **Documentation**: [Wiki](https://github.com/yourusername/veriky-ai/wiki)
- **Issues**: [GitHub Issues](https://github.com/yourusername/veriky-ai/issues)
- **Email**: support@veritrustbank.com

---

**Version 3.0.0 Deployment Guide** - Enhanced with comprehensive deployment options and best practices 