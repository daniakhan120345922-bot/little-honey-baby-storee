# Deployment Guide - Little Honey Baby Store POS

This guide covers how to deploy the application to GitHub and Vercel.

## Prerequisites

- GitHub account with Git installed
- Vercel account (free tier available)
- PostgreSQL database (e.g., on Vercel Postgres, AWS RDS, or Supabase)
- Node.js 18+ installed locally

## Step 1: Prepare for GitHub

### Create .env files (do not commit these)

Create `backend/.env`:
```
DB_USER=postgres
DB_PASSWORD=your_password
DB_HOST=your-db-host
DB_PORT=5432
DB_NAME=little_honey_pos
JWT_SECRET=your-jwt-secret-key
NODE_ENV=production
PORT=5000
CORS_ORIGIN=https://your-frontend-domain.vercel.app
```

Create `frontend/.env.production`:
```
VITE_API_URL=https://your-backend-api.vercel.app
```

### Initialize Git repository

```bash
cd c:\Users\delll\Desktop\real\little-honey-baby-store-pos
git init
git add .
git commit -m "Initial commit: POS system ready for deployment"
git remote add origin https://github.com/YOUR_USERNAME/little-honey-baby-store-pos.git
git branch -M main
git push -u origin main
```

## Step 2: Deploy Frontend to Vercel

### Option 1: Via Vercel CLI
```bash
cd frontend
npm install -g vercel
vercel
```

### Option 2: Via GitHub Integration
1. Go to https://vercel.com/new
2. Connect your GitHub repository
3. Select the `frontend` directory as the root
4. Add environment variables:
   - `VITE_API_URL`: Your backend API URL
5. Deploy

### Frontend Configuration

- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Install Command**: `npm install`

## Step 3: Deploy Backend to Vercel or Alternative Service

### Option A: Vercel (Serverless)

Vercel works best for serverless functions, but our Express app can run on it:

```bash
cd backend
vercel
```

**Note**: The free tier has limitations. Consider alternatives for production.

### Option B: Railway (Recommended for Full-Stack)

1. Go to https://railway.app
2. Connect GitHub repository
3. Add PostgreSQL database
4. Deploy backend from `backend/` directory
5. Set environment variables in Railway dashboard

### Option C: Render

1. Go to https://render.com
2. Create new Web Service
3. Connect GitHub and select repository
4. Build Command: `npm install`
5. Start Command: `npm start`
6. Add environment variables
7. Deploy

### Option D: Heroku (Legacy)

```bash
heroku login
heroku create little-honey-pos-api
heroku config:set DB_USER=... DB_PASSWORD=... etc.
git push heroku main
```

## Step 4: Set Up Database

### Option 1: Vercel Postgres

1. In Vercel dashboard, add Vercel Postgres
2. Copy connection string to `DATABASE_URL`
3. Run migrations via terminal:
```bash
psql $DATABASE_URL -f database/schema.sql
```

### Option 2: Supabase

1. Create project at https://supabase.com
2. Go to SQL Editor
3. Run `database/schema.sql`
4. Add connection details to environment variables

### Option 3: AWS RDS

1. Create RDS PostgreSQL instance
2. Configure security groups
3. Update `.env` with connection details

## Step 5: Environment Variables

### Backend Environment Variables Required

```
DB_USER=postgres
DB_PASSWORD=<secure-password>
DB_HOST=<database-host>
DB_PORT=5432
DB_NAME=little_honey_pos
JWT_SECRET=<random-jwt-secret>
NODE_ENV=production
PORT=5000
CORS_ORIGIN=https://your-frontend-domain.vercel.app
```

### Frontend Environment Variables

```
VITE_API_URL=https://your-backend-api-url
```

## Step 6: Verify Deployment

### Test Frontend
```
https://your-frontend.vercel.app
```

### Test Backend Health
```
https://your-backend-api.vercel.app/api/health
```

### Test API Connection
Frontend should load with no console errors related to API connectivity.

## Step 7: CI/CD Pipeline (Optional)

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Deploy to Vercel
      uses: amondnet/vercel-action@v25
      with:
        vercel-token: ${{ secrets.VERCEL_TOKEN }}
        github-token: ${{ secrets.GITHUB_TOKEN }}
        vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
        vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
```

## Troubleshooting

### Frontend shows "Cannot connect to API"
- Check `VITE_API_URL` environment variable
- Ensure backend CORS includes frontend origin
- Check browser console for exact error

### Database connection fails
- Verify connection string in environment variables
- Check security groups/firewall allow external connections
- Run `schema.sql` to ensure tables exist

### Build fails on Vercel
- Check `npm run build` works locally
- Verify Node.js version is 18+
- Check all dependencies are in `package.json`

### Cold starts on serverless
- Normal for serverless functions
- Consider upgrading plan or switching to containerized hosting

## Security Checklist

- [ ] JWT_SECRET is unique and long (32+ characters)
- [ ] Database password is strong and not in version control
- [ ] CORS_ORIGIN is correctly set to frontend domain
- [ ] Environment variables are set in deployment platform (not in code)
- [ ] `.env` files are in `.gitignore`
- [ ] TLS/HTTPS is enabled (automatic on Vercel)
- [ ] Database backups are configured

## Monitoring

### Set up error tracking (optional)
- Sentry for error monitoring
- LogRocket for session replay
- Datadog for performance monitoring

## Production Best Practices

1. **Database**: Set up automated backups
2. **Monitoring**: Enable error tracking and logging
3. **Security**: Use environment secrets manager
4. **Performance**: Enable CDN for static assets (Vercel does this automatically)
5. **Updates**: Schedule regular dependency updates

## Support

For deployment issues:
1. Check service-specific documentation
2. Review environment variable setup
3. Check backend logs
4. Verify database connectivity
5. Test API endpoints directly

---

**Last Updated**: June 4, 2026
