#!/bin/bash

# Production Deployment Script for VeriKYC AI Backend
# This script sets up a production-ready environment

set -e  # Exit on any error

echo "🚀 Starting VeriKYC AI Production Deployment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
APP_NAME="veriky-backend"
APP_DIR="/opt/veriky"
SERVICE_NAME="veriky-backend"
NODE_VERSION="18"
PM2_CONFIG="ecosystem.config.js"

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
    echo -e "${BLUE}=== $1 ===${NC}"
}

# Check if running as root
if [[ $EUID -eq 0 ]]; then
   print_error "This script should not be run as root"
   exit 1
fi

# Check system requirements
print_header "Checking System Requirements"

# Check Node.js version
if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed"
    exit 1
fi

NODE_VERSION_CURRENT=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION_CURRENT" -lt "$NODE_VERSION" ]; then
    print_error "Node.js version $NODE_VERSION or higher is required. Current version: $(node --version)"
    exit 1
fi

print_status "Node.js version: $(node --version)"

# Check npm
if ! command -v npm &> /dev/null; then
    print_error "npm is not installed"
    exit 1
fi

print_status "npm version: $(npm --version)"

# Check PM2
if ! command -v pm2 &> /dev/null; then
    print_warning "PM2 is not installed. Installing PM2..."
    npm install -g pm2
fi

print_status "PM2 version: $(pm2 --version)"

# Create application directory
print_header "Setting up Application Directory"

if [ ! -d "$APP_DIR" ]; then
    print_status "Creating application directory: $APP_DIR"
    sudo mkdir -p "$APP_DIR"
    sudo chown $USER:$USER "$APP_DIR"
fi

# Copy application files
print_status "Copying application files..."
cp -r . "$APP_DIR/"
cd "$APP_DIR"

# Create necessary directories
print_status "Creating necessary directories..."
mkdir -p logs
mkdir -p data
mkdir -p uploads
mkdir -p temp
mkdir -p backups
mkdir -p ssl

# Set proper permissions
print_status "Setting proper permissions..."
chmod 755 "$APP_DIR"
chmod 644 "$APP_DIR"/*.js
chmod 644 "$APP_DIR"/*.json
chmod 755 "$APP_DIR"/scripts
chmod 755 "$APP_DIR"/routes
chmod 755 "$APP_DIR"/middleware
chmod 755 "$APP_DIR"/services
chmod 755 "$APP_DIR"/config
chmod 755 "$APP_DIR"/uploads
chmod 755 "$APP_DIR"/temp
chmod 755 "$APP_DIR"/backups

# Install dependencies
print_header "Installing Dependencies"

print_status "Installing production dependencies..."
npm ci --only=production

# Create production environment file
print_header "Setting up Environment Configuration"

if [ ! -f ".env" ]; then
    print_status "Creating production environment file..."
    cp config/environment.example .env
    
    # Generate secure JWT secret
    JWT_SECRET=$(openssl rand -base64 64)
    sed -i "s/your_super_secure_jwt_secret_key_here_make_it_long_and_random/$JWT_SECRET/" .env
    
    print_warning "Please review and update the .env file with your production settings"
    print_warning "Especially update:"
    print_warning "  - Email configuration"
    print_warning "  - CORS origins"
    print_warning "  - SSL certificates (if using HTTPS)"
else
    print_status "Environment file already exists"
fi

# Create PM2 ecosystem file
print_header "Setting up PM2 Configuration"

cat > "$PM2_CONFIG" << EOF
module.exports = {
  apps: [{
    name: '$SERVICE_NAME',
    script: 'server.js',
    cwd: '$APP_DIR',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 5001
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 5001
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true,
    max_memory_restart: '512M',
    node_args: '--max-old-space-size=512',
    kill_timeout: 5000,
    wait_ready: true,
    listen_timeout: 10000,
    autorestart: true,
    watch: false,
    ignore_watch: ['node_modules', 'logs', 'uploads', 'temp'],
    max_restarts: 10,
    min_uptime: '10s',
    restart_delay: 4000
  }]
};
EOF

print_status "PM2 configuration created"

# Create systemd service file
print_header "Setting up Systemd Service"

sudo tee /etc/systemd/system/$SERVICE_NAME.service > /dev/null << EOF
[Unit]
Description=VeriKYC AI Backend
After=network.target

[Service]
Type=forking
User=$USER
WorkingDirectory=$APP_DIR
ExecStart=/usr/bin/pm2 start $PM2_CONFIG --env production
ExecReload=/usr/bin/pm2 reload $SERVICE_NAME
ExecStop=/usr/bin/pm2 stop $SERVICE_NAME
Restart=on-failure
RestartSec=10
StandardOutput=journal
StandardError=journal
SyslogIdentifier=$SERVICE_NAME

# Security settings
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=$APP_DIR
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true

# Resource limits
LimitNOFILE=65536
LimitNPROC=4096

[Install]
WantedBy=multi-user.target
EOF

# Reload systemd and enable service
sudo systemctl daemon-reload
sudo systemctl enable $SERVICE_NAME

print_status "Systemd service created and enabled"

# Setup log rotation
print_header "Setting up Log Rotation"

sudo tee /etc/logrotate.d/$SERVICE_NAME > /dev/null << EOF
$APP_DIR/logs/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 $USER $USER
    postrotate
        systemctl reload $SERVICE_NAME > /dev/null 2>&1 || true
    endscript
}
EOF

print_status "Log rotation configured"

# Setup firewall (if ufw is available)
if command -v ufw &> /dev/null; then
    print_header "Configuring Firewall"
    
    # Allow SSH (if not already allowed)
    sudo ufw allow ssh
    
    # Allow application port
    sudo ufw allow 5001/tcp
    
    # Enable firewall
    echo "y" | sudo ufw enable
    
    print_status "Firewall configured"
else
    print_warning "ufw not found. Please configure your firewall manually"
fi

# Setup SSL with Let's Encrypt (optional)
print_header "SSL Configuration"

read -p "Do you want to set up SSL with Let's Encrypt? (y/n): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    if command -v certbot &> /dev/null; then
        read -p "Enter your domain name: " DOMAIN_NAME
        if [ ! -z "$DOMAIN_NAME" ]; then
            print_status "Setting up SSL for domain: $DOMAIN_NAME"
            sudo certbot certonly --standalone -d $DOMAIN_NAME --non-interactive --agree-tos --email admin@$DOMAIN_NAME
            
            # Copy certificates
            sudo cp /etc/letsencrypt/live/$DOMAIN_NAME/privkey.pem $APP_DIR/ssl/private.key
            sudo cp /etc/letsencrypt/live/$DOMAIN_NAME/fullchain.pem $APP_DIR/ssl/certificate.crt
            sudo chown $USER:$USER $APP_DIR/ssl/*
            
            # Update environment file
            sed -i 's/SSL_ENABLED=false/SSL_ENABLED=true/' .env
            
            print_status "SSL certificates installed"
        fi
    else
        print_warning "certbot not found. Please install certbot for SSL setup"
    fi
fi

# Initialize database
print_header "Initializing Database"

print_status "Starting application to initialize database..."
pm2 start $PM2_CONFIG --env production

# Wait for application to start
sleep 10

# Check if application is running
if pm2 list | grep -q "$SERVICE_NAME.*online"; then
    print_status "Application started successfully"
    
    # Test health endpoint
    if curl -f http://localhost:5001/health > /dev/null 2>&1; then
        print_status "Health check passed"
    else
        print_warning "Health check failed. Check logs for details"
    fi
else
    print_error "Application failed to start. Check logs for details"
    pm2 logs $SERVICE_NAME --lines 20
    exit 1
fi

# Setup monitoring
print_header "Setting up Monitoring"

# Install monitoring tools
npm install -g pm2-logrotate

# Configure PM2 log rotation
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 30
pm2 set pm2-logrotate:compress true

print_status "Monitoring configured"

# Create backup script
print_header "Setting up Backup System"

cat > "$APP_DIR/scripts/backup.sh" << 'EOF'
#!/bin/bash

# Backup script for VeriKYC AI Backend
BACKUP_DIR="./backups"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="veriky_backup_$DATE.tar.gz"

# Create backup directory if it doesn't exist
mkdir -p $BACKUP_DIR

# Create backup
tar -czf "$BACKUP_DIR/$BACKUP_FILE" \
    --exclude='node_modules' \
    --exclude='logs' \
    --exclude='temp' \
    --exclude='uploads' \
    --exclude='backups' \
    .

# Keep only last 7 backups
cd $BACKUP_DIR
ls -t | tail -n +8 | xargs -r rm

echo "Backup created: $BACKUP_FILE"
EOF

chmod +x "$APP_DIR/scripts/backup.sh"

# Setup cron job for backups
(crontab -l 2>/dev/null; echo "0 2 * * * cd $APP_DIR && ./scripts/backup.sh") | crontab -

print_status "Backup system configured"

# Final setup
print_header "Final Configuration"

# Save PM2 configuration
pm2 save

# Setup PM2 startup script
pm2 startup

print_status "PM2 startup script configured"

# Create status script
cat > "$APP_DIR/scripts/status.sh" << 'EOF'
#!/bin/bash

echo "=== VeriKYC AI Backend Status ==="
echo "Service Status:"
systemctl status veriky-backend --no-pager -l

echo -e "\nPM2 Status:"
pm2 status

echo -e "\nApplication Logs (last 10 lines):"
pm2 logs veriky-backend --lines 10

echo -e "\nDisk Usage:"
df -h $PWD

echo -e "\nMemory Usage:"
free -h
EOF

chmod +x "$APP_DIR/scripts/status.sh"

# Create restart script
cat > "$APP_DIR/scripts/restart.sh" << 'EOF'
#!/bin/bash

echo "Restarting VeriKYC AI Backend..."
pm2 restart veriky-backend
echo "Restart completed"
EOF

chmod +x "$APP_DIR/scripts/restart.sh"

print_header "Deployment Complete!"

echo -e "${GREEN}✅ VeriKYC AI Backend has been successfully deployed to production!${NC}"
echo
echo "📋 Next Steps:"
echo "1. Review and update the .env file with your production settings"
echo "2. Test the application: curl http://localhost:5001/health"
echo "3. Check logs: pm2 logs veriky-backend"
echo "4. Monitor status: ./scripts/status.sh"
echo "5. Restart service: ./scripts/restart.sh"
echo
echo "🔧 Useful Commands:"
echo "  - Start service: sudo systemctl start veriky-backend"
echo "  - Stop service: sudo systemctl stop veriky-backend"
echo "  - Restart service: sudo systemctl restart veriky-backend"
echo "  - View logs: sudo journalctl -u veriky-backend -f"
echo "  - PM2 logs: pm2 logs veriky-backend"
echo "  - PM2 restart: pm2 restart veriky-backend"
echo
echo "🔒 Security Notes:"
echo "  - Firewall is configured to allow port 5001"
echo "  - SSL is configured (if you chose to set it up)"
echo "  - Log rotation is enabled"
echo "  - Automatic backups are scheduled"
echo
echo "📊 Monitoring:"
echo "  - Health check: http://localhost:5001/health"
echo "  - System status: http://localhost:5001/api/system/status"
echo "  - Manual cleanup: POST http://localhost:5001/api/system/cleanup"
echo
echo "🎉 Your VeriKYC AI Backend is now production-ready!"
