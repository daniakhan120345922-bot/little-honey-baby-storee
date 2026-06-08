#!/bin/bash

# Little Honey Baby Store POS - Deployment Script
# This script automates the deployment process on Ubuntu VPS

set -e

echo "========================================"
echo "Little Honey Baby Store POS Deployment"
echo "========================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
APP_DIR="/var/www/little-honey-pos"
BACKUP_DIR="/var/backups/little-honey-pos"
DOMAIN="yourdomain.com"  # Change this to your actual domain
EMAIL="admin@yourdomain.com"  # Change this to your email for SSL

# Function to print colored output
print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

# Check if running as root
if [ "$EUID" -ne 0 ]; then
    print_error "Please run as root"
    exit 1
fi

# Update system
echo "Updating system packages..."
apt update && apt upgrade -y
print_success "System updated"

# Install required packages
echo "Installing required packages..."
apt install -y curl wget git nginx nodejs npm postgresql postgresql-contrib pm2 certbot python3-certbot-nginx
print_success "Required packages installed"

# Install Docker
echo "Installing Docker..."
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
usermod -aG docker $USER
print_success "Docker installed"

# Install Docker Compose
echo "Installing Docker Compose..."
curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
chmod +x /usr/local/bin/docker-compose
print_success "Docker Compose installed"

# Create application directory
echo "Creating application directory..."
mkdir -p $APP_DIR
mkdir -p $BACKUP_DIR
mkdir -p /var/www/certbot
print_success "Application directory created"

# Clone or update repository
if [ -d "$APP_DIR/.git" ]; then
    echo "Updating repository..."
    cd $APP_DIR
    git pull origin main
else
    echo "Cloning repository..."
    git clone https://github.com/yourusername/little-honey-baby-store-pos.git $APP_DIR
fi
cd $APP_DIR
print_success "Repository updated"

# Setup environment variables
echo "Setting up environment variables..."
if [ ! -f "$APP_DIR/backend/.env" ]; then
    cp $APP_DIR/backend/.env.production.example $APP_DIR/backend/.env
    print_warning "Please update backend/.env with your actual values"
fi

if [ ! -f "$APP_DIR/frontend/.env" ]; then
    cp $APP_DIR/frontend/.env.production.example $APP_DIR/frontend/.env
    print_warning "Please update frontend/.env with your actual values"
fi

# Update domain in nginx config
sed -i "s/yourdomain.com/$DOMAIN/g" $APP_DIR/nginx/nginx.conf

# Build and start with Docker Compose
echo "Building and starting services..."
cd $APP_DIR
docker-compose down
docker-compose build
docker-compose up -d
print_success "Services started"

# Setup SSL certificate
echo "Setting up SSL certificate..."
if [ ! -d "/etc/nginx/ssl" ]; then
    mkdir -p /etc/nginx/ssl
fi

# Request SSL certificate
certbot certonly --standalone -d $DOMAIN -d www.$DOMAIN --email $EMAIL --agree-tos --non-interactive

# Copy SSL certificates to nginx directory
cp /etc/letsencrypt/live/$DOMAIN/fullchain.pem /etc/nginx/ssl/
cp /etc/letsencrypt/live/$DOMAIN/privkey.pem /etc/nginx/ssl/
cp /etc/letsencrypt/live/$DOMAIN/chain.pem /etc/nginx/ssl/
print_success "SSL certificates installed"

# Setup Nginx
echo "Setting up Nginx..."
cp $APP_DIR/nginx/nginx.conf /etc/nginx/sites-available/little-honey-pos
ln -sf /etc/nginx/sites-available/little-honey-pos /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl restart nginx
print_success "Nginx configured"

# Setup auto-renewal for SSL
echo "Setting up SSL auto-renewal..."
(crontab -l 2>/dev/null; echo "0 0,12 * * * certbot renew --quiet && systemctl reload nginx") | crontab -
print_success "SSL auto-renewal configured"

# Setup PM2 for backend (alternative to Docker)
echo "Setting up PM2..."
cd $APP_DIR/backend
pm2 start ecosystem.config.js --env production
pm2 save
pm2 startup
print_success "PM2 configured"

# Setup firewall
echo "Configuring firewall..."
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 5000/tcp
ufw --force enable
print_success "Firewall configured"

# Create backup script
echo "Creating backup script..."
cat > /usr/local/bin/backup-little-honey-pos.sh << 'EOF'
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/var/backups/little-honey-pos"
APP_DIR="/var/www/little-honey-pos"

# Backup database
docker exec little_honey_pos_db pg_dump -U postgres little_honey_pos > $BACKUP_DIR/db_backup_$DATE.sql

# Backup application files
tar -czf $BACKUP_DIR/app_backup_$DATE.tar.gz $APP_DIR

# Keep only last 7 days of backups
find $BACKUP_DIR -name "*.sql" -mtime +7 -delete
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete
EOF

chmod +x /usr/local/bin/backup-little-honey-pos.sh
print_success "Backup script created"

# Setup daily backup cron job
(crontab -l 2>/dev/null; echo "0 2 * * * /usr/local/bin/backup-little-honey-pos.sh") | crontab -
print_success "Daily backup scheduled"

echo "========================================"
print_success "Deployment completed successfully!"
echo "========================================"
echo ""
echo "Next steps:"
echo "1. Update environment variables in backend/.env and frontend/.env"
echo "2. Update DOMAIN and EMAIL in this script"
echo "3. Access your application at https://$DOMAIN"
echo "4. Default admin credentials: admin@littlehoney.com / admin123 (CHANGE THIS!)"
echo ""
echo "Useful commands:"
echo "- View logs: docker-compose logs -f"
echo "- Restart services: docker-compose restart"
echo "- Stop services: docker-compose down"
echo "- Backup database: /usr/local/bin/backup-little-honey-pos.sh"
echo "- View PM2 status: pm2 status"
