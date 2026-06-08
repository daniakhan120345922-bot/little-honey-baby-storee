#!/bin/bash

# Little Honey Baby Store POS - Restore Script
# This script restores the database and application files from backup

set -e

# Configuration
BACKUP_DIR="/var/backups/little-honey-pos"
APP_DIR="/var/www/little-honey-pos"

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

# Check if backup directory exists
if [ ! -d "$BACKUP_DIR" ]; then
    print_error "Backup directory not found: $BACKUP_DIR"
    exit 1
fi

echo "========================================"
echo "Little Honey Baby Store POS Restore"
echo "========================================"
echo ""

# List available backups
echo "Available backups:"
echo ""
ls -lh $BACKUP_DIR/*.sql.gz 2>/dev/null || echo "No database backups found"
echo ""
ls -lh $BACKUP_DIR/*.tar.gz 2>/dev/null || echo "No application backups found"
echo ""

# Ask user which backup to restore
read -p "Enter the backup date (format: YYYYMMDD_HHMMSS): " BACKUP_DATE

if [ -z "$BACKUP_DATE" ]; then
    print_error "No backup date provided"
    exit 1
fi

DB_BACKUP="$BACKUP_DIR/db_backup_$BACKUP_DATE.sql.gz"
APP_BACKUP="$BACKUP_DIR/app_backup_$BACKUP_DATE.tar.gz"
ENV_BACKUP="$BACKUP_DIR/env_backup_$BACKUP_DATE.tar.gz"

# Confirm restore
echo ""
print_warning "This will restore from backup dated: $BACKUP_DATE"
echo "This action cannot be undone!"
read -p "Are you sure you want to continue? (yes/no): " CONFIRM

if [ "$CONFIRM" != "yes" ]; then
    echo "Restore cancelled"
    exit 0
fi

# Stop services
echo "Stopping services..."
cd $APP_DIR
docker-compose down
print_success "Services stopped"

# Restore database
if [ -f "$DB_BACKUP" ]; then
    echo "Restoring database..."
    gunzip -c $DB_BACKUP | docker exec -i little_honey_pos_db psql -U postgres little_honey_pos
    print_success "Database restored"
else
    print_warning "Database backup not found: $DB_BACKUP"
fi

# Restore application files
if [ -f "$APP_BACKUP" ]; then
    echo "Restoring application files..."
    tar -xzf $APP_BACKUP -C /
    print_success "Application files restored"
else
    print_warning "Application backup not found: $APP_BACKUP"
fi

# Restore environment files
if [ -f "$ENV_BACKUP" ]; then
    echo "Restoring environment files..."
    tar -xzf $ENV_BACKUP -C /
    print_success "Environment files restored"
else
    print_warning "Environment backup not found: $ENV_BACKUP"
fi

# Start services
echo "Starting services..."
cd $APP_DIR
docker-compose up -d
print_success "Services started"

echo ""
echo "========================================"
print_success "Restore completed successfully!"
echo "========================================"
