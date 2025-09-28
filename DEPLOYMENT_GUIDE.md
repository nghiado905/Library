# Deployment Guide - Library Management System

## Tổng quan
Hướng dẫn deploy hệ thống Library Management lên production environment với các tùy chọn khác nhau.

## Kiến trúc Production

```
Internet → Load Balancer → Web Server (Nginx)
                        ↓
                  Frontend (Next.js)
                        ↓
                  Backend (Flask)
                        ↓
                  Database (MongoDB)
```

## 1. Backend Deployment (Flask)

### 1.1 Production Setup

#### Cài đặt Dependencies
```bash
# Tạo virtual environment
python -m venv venv
source venv/bin/activate  # Linux/Mac
# hoặc
venv\Scripts\activate     # Windows

# Cài đặt production dependencies
pip install flask flask-cors pymongo bcrypt pyjwt gunicorn
```

#### Production Configuration
```python
# config.py
import os

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'your-secret-key-here'
    MONGODB_URI = os.environ.get('MONGODB_URI') or 'mongodb://localhost:27017/library_management'
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY') or 'your-jwt-secret'
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES = 30
    DEBUG = False

class DevelopmentConfig(Config):
    DEBUG = True

class ProductionConfig(Config):
    DEBUG = False
```

#### Gunicorn Configuration
```python
# gunicorn.conf.py
bind = "0.0.0.0:8000"
workers = 4
worker_class = "sync"
worker_connections = 1000
timeout = 30
keepalive = 2
max_requests = 1000
max_requests_jitter = 100
preload_app = True
```

#### Systemd Service
```ini
# /etc/systemd/system/library-api.service
[Unit]
Description=Library Management API
After=network.target

[Service]
Type=notify
User=www-data
Group=www-data
WorkingDirectory=/var/www/library-management/backend
Environment=PATH=/var/www/library-management/backend/venv/bin
ExecStart=/var/www/library-management/backend/venv/bin/gunicorn --config gunicorn.conf.py library_api:app
ExecReload=/bin/kill -s HUP $MAINPID
Restart=always

[Install]
WantedBy=multi-user.target
```

### 1.2 MongoDB Production Setup

#### MongoDB Configuration
```yaml
# /etc/mongod.conf
storage:
  dbPath: /var/lib/mongodb
  journal:
    enabled: true

systemLog:
  destination: file
  logAppend: true
  path: /var/log/mongodb/mongod.log

net:
  port: 27017
  bindIp: 127.0.0.1

security:
  authorization: enabled

replication:
  replSetName: "rs0"
```

#### MongoDB User Setup
```javascript
// Create admin user
use admin
db.createUser({
  user: "admin",
  pwd: "secure-password",
  roles: ["userAdminAnyDatabase", "dbAdminAnyDatabase", "readWriteAnyDatabase"]
})

// Create application user
use library_management
db.createUser({
  user: "library_user",
  pwd: "library-password",
  roles: ["readWrite"]
})
```

### 1.3 Nginx Configuration

```nginx
# /etc/nginx/sites-available/library-management
upstream flask_backend {
    server 127.0.0.1:8000;
}

upstream nextjs_frontend {
    server 127.0.0.1:3000;
}

server {
    listen 80;
    server_name your-domain.com;
    
    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;
    
    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512;
    ssl_prefer_server_ciphers off;
    
    # API Routes
    location /api/ {
        proxy_pass http://flask_backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_connect_timeout 30s;
        proxy_send_timeout 30s;
        proxy_read_timeout 30s;
    }
    
    # Frontend Routes
    location / {
        proxy_pass http://nextjs_frontend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_cache_bypass $http_upgrade;
    }
    
    # Static files
    location /_next/static/ {
        proxy_pass http://nextjs_frontend;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

## 2. Frontend Deployment (Next.js)

### 2.1 Production Build

#### Build Configuration
```javascript
// next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL}/api/:path*`,
      },
    ]
  },
}

module.exports = nextConfig
```

#### Environment Variables
```bash
# .env.production
NEXT_PUBLIC_API_URL=https://your-domain.com
NEXT_PUBLIC_APP_NAME=Library Management System
NODE_ENV=production
```

#### Build Process
```bash
# Install dependencies
npm ci --only=production

# Build for production
npm run build

# Start production server
npm start
```

### 2.2 PM2 Configuration

```javascript
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'library-frontend',
    script: 'npm',
    args: 'start',
    cwd: '/var/www/library-management/frontend',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: '/var/log/library/frontend-error.log',
    out_file: '/var/log/library/frontend-out.log',
    log_file: '/var/log/library/frontend.log',
    time: true
  }]
}
```

## 3. Docker Deployment

### 3.1 Backend Dockerfile

```dockerfile
# backend/Dockerfile
FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements and install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Create non-root user
RUN useradd -m -u 1000 appuser && chown -R appuser:appuser /app
USER appuser

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=30s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8000/init-sample-data || exit 1

# Run application
CMD ["gunicorn", "--config", "gunicorn.conf.py", "library_api:app"]
```

### 3.2 Frontend Dockerfile

```dockerfile
# frontend/Dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --only=production

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Production image
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000

CMD ["node", "server.js"]
```

### 3.3 Docker Compose

```yaml
# docker-compose.yml
version: '3.8'

services:
  mongodb:
    image: mongo:6.0
    container_name: library-mongodb
    restart: unless-stopped
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: secure-password
      MONGO_INITDB_DATABASE: library_management
    volumes:
      - mongodb_data:/data/db
      - ./mongodb-init.js:/docker-entrypoint-initdb.d/mongodb-init.js:ro
    ports:
      - "27017:27017"
    networks:
      - library-network

  backend:
    build: ./backend
    container_name: library-backend
    restart: unless-stopped
    environment:
      MONGODB_URI: mongodb://admin:secure-password@mongodb:27017/library_management?authSource=admin
      SECRET_KEY: your-secret-key-here
      JWT_SECRET_KEY: your-jwt-secret-here
    depends_on:
      - mongodb
    ports:
      - "8000:8000"
    networks:
      - library-network

  frontend:
    build: ./library-management
    container_name: library-frontend
    restart: unless-stopped
    environment:
      NEXT_PUBLIC_API_URL: http://backend:8000
    depends_on:
      - backend
    ports:
      - "3000:3000"
    networks:
      - library-network

  nginx:
    image: nginx:alpine
    container_name: library-nginx
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
    depends_on:
      - frontend
      - backend
    networks:
      - library-network

volumes:
  mongodb_data:

networks:
  library-network:
    driver: bridge
```

## 4. Cloud Deployment

### 4.1 AWS Deployment

#### EC2 Setup
```bash
# Launch EC2 instance (t3.medium recommended)
# Install Docker
sudo yum update -y
sudo yum install -y docker
sudo service docker start
sudo usermod -a -G docker ec2-user

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/download/1.29.2/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Clone repository
git clone https://github.com/your-repo/library-management.git
cd library-management

# Deploy with Docker Compose
docker-compose up -d
```

#### RDS MongoDB Atlas
```javascript
// Connection string for MongoDB Atlas
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/library_management?retryWrites=true&w=majority
```

#### Application Load Balancer
```yaml
# ALB configuration
Target Groups:
  - Backend: Port 8000, Health check: /init-sample-data
  - Frontend: Port 3000, Health check: /

Listeners:
  - Port 80: Redirect to 443
  - Port 443: Forward to target groups based on path
    - /api/* → Backend target group
    - /* → Frontend target group
```

### 4.2 DigitalOcean Deployment

#### Droplet Setup
```bash
# Create droplet (4GB RAM, 2 CPUs recommended)
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Deploy application
git clone https://github.com/your-repo/library-management.git
cd library-management
docker-compose up -d
```

#### Managed MongoDB
```javascript
// DigitalOcean Managed MongoDB connection
MONGODB_URI=mongodb://username:password@cluster-address:27017/library_management?ssl=true&authSource=admin
```

### 4.3 Heroku Deployment

#### Backend (Heroku)
```bash
# Create Heroku app
heroku create library-api-backend

# Add MongoDB addon
heroku addons:create mongolab:sandbox

# Set environment variables
heroku config:set SECRET_KEY=your-secret-key
heroku config:set JWT_SECRET_KEY=your-jwt-secret

# Deploy
git subtree push --prefix backend heroku main
```

#### Frontend (Vercel)
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy to Vercel
cd library-management
vercel

# Set environment variables
vercel env add NEXT_PUBLIC_API_URL production
# Enter: https://library-api-backend.herokuapp.com
```

## 5. Monitoring & Logging

### 5.1 Application Monitoring

#### PM2 Monitoring
```bash
# Install PM2 monitoring
pm2 install pm2-server-monit

# View monitoring dashboard
pm2 monit
```

#### Health Checks
```python
# backend/health.py
@app.route('/health')
def health_check():
    try:
        # Check database connection
        db.admin.command('ping')
        return jsonify({"status": "healthy", "database": "connected"}), 200
    except Exception as e:
        return jsonify({"status": "unhealthy", "error": str(e)}), 500
```

### 5.2 Logging Configuration

#### Backend Logging
```python
# backend/logging_config.py
import logging
from logging.handlers import RotatingFileHandler

def setup_logging(app):
    if not app.debug:
        file_handler = RotatingFileHandler('logs/library_api.log', maxBytes=10240, backupCount=10)
        file_handler.setFormatter(logging.Formatter(
            '%(asctime)s %(levelname)s: %(message)s [in %(pathname)s:%(lineno)d]'
        ))
        file_handler.setLevel(logging.INFO)
        app.logger.addHandler(file_handler)
        
        app.logger.setLevel(logging.INFO)
        app.logger.info('Library API startup')
```

#### Frontend Logging
```javascript
// lib/logger.js
const logger = {
  info: (message, data) => {
    console.log(`[INFO] ${message}`, data)
  },
  error: (message, error) => {
    console.error(`[ERROR] ${message}`, error)
  },
  warn: (message, data) => {
    console.warn(`[WARN] ${message}`, data)
  }
}

export default logger
```

## 6. Security Configuration

### 6.1 SSL/TLS Setup

#### Let's Encrypt
```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Obtain SSL certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

### 6.2 Firewall Configuration

```bash
# UFW setup
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

### 6.3 Environment Security

```bash
# Generate secure keys
openssl rand -hex 32  # For SECRET_KEY
openssl rand -hex 32  # For JWT_SECRET_KEY

# Set secure permissions
chmod 600 .env
chown root:root .env
```

## 7. Backup & Recovery

### 7.1 Database Backup

```bash
# MongoDB backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
mongodump --db library_management --out /backup/mongodb_$DATE

# Compress backup
tar -czf /backup/mongodb_$DATE.tar.gz /backup/mongodb_$DATE

# Upload to S3 (optional)
aws s3 cp /backup/mongodb_$DATE.tar.gz s3://your-backup-bucket/

# Clean old backups (keep 7 days)
find /backup -name "mongodb_*" -mtime +7 -delete
```

### 7.2 Application Backup

```bash
# Backup application files
tar -czf /backup/app_$(date +%Y%m%d).tar.gz /var/www/library-management/

# Backup configuration files
cp -r /etc/nginx/sites-available/library-management /backup/
cp -r /etc/systemd/system/library-api.service /backup/
```

## 8. Performance Optimization

### 8.1 Database Optimization

```javascript
// MongoDB indexes
db.books.createIndex({ "title": "text", "author": "text", "genre": "text" })
db.books.createIndex({ "book_id": 1 })
db.users.createIndex({ "username": 1 }, { unique: true })
db.logs.createIndex({ "user_id": 1, "timestamp": -1 })
db.logs.createIndex({ "book_id": 1, "activity": 1 })
```

### 8.2 Application Optimization

```python
# Redis caching (optional)
import redis
from flask_caching import Cache

redis_client = redis.Redis(host='localhost', port=6379, db=0)
cache = Cache(app, config={'CACHE_TYPE': 'redis', 'CACHE_REDIS_URL': 'redis://localhost:6379/0'})

@app.route('/api/books')
@cache.cached(timeout=300)  # Cache for 5 minutes
def get_all_books():
    # Implementation
```

## 9. Troubleshooting

### 9.1 Common Issues

#### Service Won't Start
```bash
# Check service status
sudo systemctl status library-api

# Check logs
sudo journalctl -u library-api -f

# Check port usage
sudo netstat -tlnp | grep :8000
```

#### Database Connection Issues
```bash
# Test MongoDB connection
mongo --host localhost --port 27017 library_management

# Check MongoDB logs
sudo tail -f /var/log/mongodb/mongod.log
```

#### Nginx Issues
```bash
# Test configuration
sudo nginx -t

# Check error logs
sudo tail -f /var/log/nginx/error.log

# Reload configuration
sudo systemctl reload nginx
```

### 9.2 Performance Issues

#### High Memory Usage
```bash
# Check memory usage
free -h
htop

# Check application memory
pm2 monit
```

#### Slow Response Times
```bash
# Check database performance
db.stats()
db.books.explain("executionStats").find({"title": /search/})

# Check application logs
tail -f /var/log/library/api.log
```

## 10. Maintenance

### 10.1 Regular Maintenance Tasks

```bash
# Weekly maintenance script
#!/bin/bash

# Update system packages
sudo apt update && sudo apt upgrade -y

# Clean old logs
sudo find /var/log -name "*.log" -mtime +30 -delete

# Database maintenance
mongo library_management --eval "db.runCommand({compact: 'logs'})"

# Application restart (if needed)
sudo systemctl restart library-api
```

### 10.2 Monitoring Checklist

- [ ] Check disk space usage
- [ ] Monitor memory usage
- [ ] Review error logs
- [ ] Test backup restoration
- [ ] Update SSL certificates
- [ ] Check security updates
- [ ] Monitor database performance
- [ ] Review user activity logs
