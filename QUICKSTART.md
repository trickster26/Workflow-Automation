# 🚀 Quick Start Guide

## Option 1: Manual Installation (Recommended)

### 1. Install Dependencies

```bash
# Install root dependencies
npm install --ignore-scripts

# Install shared package
cd packages/shared
npm install
npm run build
cd ../..

# Install backend
cd packages/backend
npm install
cd ../..

# Install frontend
cd packages/frontend
npm install
cd ../..
```

### 2. Set up Environment

**Backend (.env in packages/backend/):**
```env
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=your_password
DB_NAME=workflow_platform

REDIS_HOST=localhost
REDIS_PORT=6379

JWT_SECRET=your-super-secret-jwt-key-here
JWT_REFRESH_SECRET=your-super-secret-refresh-key-here
```

**Frontend (.env in packages/frontend/):**
```env
VITE_API_URL=http://localhost:3000/api
```

### 3. Set up Database

**Option A: Using MySQL Command Line**
```sql
CREATE DATABASE workflow_platform;
```

**Option B: Using the provided SQL file**
```bash
mysql -u root -p < setup-database.sql
```

**Option C: Using MySQL Workbench or phpMyAdmin**
- Import the `setup-database.sql` file
- Or manually create a database named `workflow_platform`

### 4. Start Development

```bash
npm run dev
```

This will start:
- Frontend: http://localhost:5173
- Backend API: http://localhost:3000

## Option 2: Using Setup Script

```bash
npm run setup
```

## Option 3: Docker (Production)

```bash
# Make sure you have Docker and Docker Compose installed
docker-compose up -d
```

## Troubleshooting

### If npm install fails:
1. Delete all node_modules folders
2. Follow the manual installation steps above
3. Make sure you have Node.js 18+ installed

### If the app doesn't start:
1. Check that MySQL and Redis are running
2. Verify your .env files are configured correctly
3. Check the console for any error messages

### Database Issues:
1. Make sure MySQL is running on port 3306
2. Create the database: `CREATE DATABASE workflow_platform;`
3. Check your database credentials in the .env file