# GitHub & Deployment Quick Start

## Quick Setup for Deployment

### 1. Initialize Git (One Time)

```powershell
cd C:\Users\delll\Desktop\real\little-honey-baby-store-pos

# Initialize git
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit: POS system ready for deployment"

# Add remote (replace YOUR_USERNAME)
git remote add origin https://github.com/YOUR_USERNAME/little-honey-baby-store-pos.git

# Push to GitHub
git branch -M main
git push -u origin main
```

### 2. Environment Setup

#### Backend Environment (`backend/.env`)

```env
# Database Configuration
DB_USER=postgres
DB_PASSWORD=your-secure-password
DB_HOST=localhost
DB_PORT=5432
DB_NAME=little_honey_pos

# Application
NODE_ENV=production
PORT=5000

# Security
JWT_SECRET=your-random-jwt-secret-32-chars-minimum

# CORS
CORS_ORIGIN=http://localhost:3000
```

#### Frontend Environment (`frontend/.env.production`)

```env
VITE_API_URL=http://localhost:5000
```

### 3. Local Development

```powershell
# Backend
cd backend
npm install
npm start

# Frontend (in new terminal)
cd frontend
npm install
npm run dev
```

### 4. Production Build

```powershell
# Frontend Production Build
cd frontend
npm run build

# Backend is ready (no build needed)
```

### 5. Deploy to Vercel

**Frontend:**
```powershell
cd frontend
npm install -g vercel
vercel --prod
```

**Backend** - Use Railway, Render, or Heroku (see DEPLOYMENT.md for details)

## Project Structure

```
little-honey-baby-store-pos/
├── backend/              # Express API server
│   ├── controllers/      # Business logic
│   ├── routes/          # API routes
│   ├── middleware/       # Auth, error handling
│   ├── config/          # Database config
│   ├── package.json     # Backend dependencies
│   ├── server.js        # Express app entry
│   └── vercel.json      # Vercel config
├── frontend/            # React + Vite app
│   ├── src/            # React components
│   ├── dist/           # Production build (after npm run build)
│   ├── package.json    # Frontend dependencies
│   ├── vite.config.ts  # Vite config
│   └── vercel.json     # Vercel config
├── database/           # SQL schema
│   └── schema.sql      # Database tables
├── DEPLOYMENT.md       # Full deployment guide
├── README.md           # Project overview
├── vercel.json         # Root Vercel config
└── .gitignore          # Git ignore rules
```

## Common Commands

```powershell
# Install all dependencies
cd backend && npm install
cd ../frontend && npm install

# Start development servers
cd backend && npm run dev          # Terminal 1
cd frontend && npm run dev         # Terminal 2

# Build for production
cd frontend && npm run build

# Run backend in production
cd backend && npm start

# Push changes to GitHub
git add .
git commit -m "Your commit message"
git push origin main
```

## Deployment Checklist

- [ ] Git repository initialized and pushed to GitHub
- [ ] Environment variables configured in deployment platform
- [ ] Database created and schema.sql executed
- [ ] Frontend build (`npm run build`) succeeds
- [ ] Backend health endpoint responds (`/api/health`)
- [ ] CORS configured correctly
- [ ] Frontend `.env.production` has correct API URL
- [ ] Backend `.env` has correct database credentials

## Next Steps

1. **GitHub**: Push code to your GitHub repository
2. **Frontend**: Deploy frontend to Vercel
3. **Backend**: Deploy backend to Railway/Render/Heroku
4. **Database**: Set up PostgreSQL on cloud provider
5. **Monitor**: Set up error tracking and monitoring

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed deployment instructions.
