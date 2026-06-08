#!/bin/bash

# Little Honey Baby Store POS - Backup Script
# This script creates backups of the database and application files

set -e

# Configuration
BACKUP_DIR="/var/backups/little-honey-pos"
APP_DIR="/var/www/little-honey-pos"
DATE=$(date +%Y%m%d_%H%M%S)
RETENTION_DAYS=7

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

# Create backup directory if it doesn't exist
mkdir -p $BACKUP_DIR

echo "========================================"
echo "Little Honey Baby Store POS Backup"
echo "========================================"
echo "Date: $(date)"
echo ""

# Backup PostgreSQL database
echo "Backing up PostgreSQL database..."
if docker ps | grep -q little_honey_pos_db; then
    docker exec little_honey_pos_db pg_dump -U postgres little_honey_pos > $BACKUP_DIR/db_backup_$DATE.sql
    gzip $BACKUP_DIR/db_backup_$DATE.sql
    print_success "Database backup completed"
else
    print_error "Database container not running"
    exit 1
fi

# Backup application files
echo "Backing up application files..."
tar -czf $BACKUP_DIR/app_backup_$DATE.tar.gz $APP_DIR --exclude=node_modules --exclude=.git --exclude=logs
print_success "Application files backup completed"

# Backup environment files
echo "Backing up environment files..."
tar -czf $BACKUP_DIR/env_backup_$DATE.tar.gz $APP_DIR/backend/.env $APP_DIR/frontend/.env
print_success "Environment files backup completed"

# Clean old backups
echo "Cleaning old backups (older than $RETENTION_DAYS days)..."
find $BACKUP_DIR -name "*.sql.gz" -mtime +$RETENTION_DAYS -delete
find $BACKUP_DIR -name "*.tar.gz" -mtime +$RETENTION_DAYS -delete
print_success "Old backups cleaned"

# Display backup summary
echo ""
echo "========================================"
print_success "Backup completed successfully!"
echo "========================================"
echo ""
echo "Backup location: $BACKUP_DIR"
echo "Backup files:"
ls -lh $BACKUP_DIR/*_$DATE* 2>/dev/null || echo "No backup files found"
echo ""
echo "Total disk usage:"
du -sh $BACKUP_DIR
