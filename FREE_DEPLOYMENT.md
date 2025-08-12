# 🆓 Free Deployment Guide - VeriKYC AI v3.0.0

This guide provides step-by-step instructions for deploying your VeriKYC AI application **completely FREE** using various platforms.

## 🎯 Best Free Options

### 1. **Render.com** (Recommended - Easiest)
### 2. **Railway.app** (Great Alternative)
### 3. **Vercel + Railway** (Frontend + Backend)
### 4. **Netlify + Railway** (Frontend + Backend)
### 5. **GitHub Pages + Railway** (Frontend + Backend)

---

## 🚀 Option 1: Render.com (Recommended)

**Why Render?** Free tier includes:
- ✅ 750 hours/month (enough for 24/7)
- ✅ Automatic deployments from GitHub
- ✅ Custom domains
- ✅ SSL certificates
- ✅ Database included

### Step 1: Prepare Your Repository

```bash
# Ensure your repository is on GitHub
git push origin main
```

### Step 2: Deploy on Render

1. **Go to [Render.com](https://render.com)** and sign up with GitHub
2. **Click "New +"** → **"Web Service"**
3. **Connect your GitHub repository**: `https://github.com/Subhra033/veriky-ai-kyc`
4. **Configure the service:**

```
Name: veriky-ai-kyc
Environment: Node
Build Command: npm run install:all && npm run build
Start Command: npm start
```

5. **Add Environment Variables:**

```env
NODE_ENV=production
PORT=10000
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_EXPIRES_IN=24h
DB_PATH=./data/veriky.db
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=10485760
```

6. **Click "Create Web Service"**

**Your app will be live at:** `https://your-app-name.onrender.com`

---

## 🚂 Option 2: Railway.app

**Why Railway?** Free tier includes:
- ✅ $5 credit monthly
- ✅ Automatic deployments
- ✅ Database included
- ✅ Custom domains

### Step 1: Deploy on Railway

1. **Go to [Railway.app](https://railway.app)** and sign up with GitHub
2. **Click "New Project"** → **"Deploy from GitHub repo"**
3. **Select your repository**: `Subhra033/veriky-ai-kyc`
4. **Railway will automatically detect it's a Node.js app**

### Step 2: Configure Environment Variables

In Railway dashboard, go to **Variables** tab and add:

```env
NODE_ENV=production
PORT=3000
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_EXPIRES_IN=24h
DB_PATH=./data/veriky.db
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=10485760
```

### Step 3: Deploy

Railway will automatically:
- Install dependencies
- Build the frontend
- Start the server

**Your app will be live at:** `https://your-app-name.railway.app`

---

## 🌐 Option 3: Vercel (Frontend) + Railway (Backend)

**Split deployment for better performance**

### Step 1: Deploy Backend on Railway

1. **Create a new Railway project**
2. **Connect your GitHub repo**
3. **Set the root directory to `backend`**
4. **Add environment variables:**

```env
NODE_ENV=production
PORT=3000
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=24h
DB_PATH=./data/veriky.db
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=10485760
```

5. **Set the start command:** `node server.js`

### Step 2: Deploy Frontend on Vercel

1. **Go to [Vercel.com](https://vercel.com)** and sign up with GitHub
2. **Import your repository**
3. **Configure build settings:**

```
Framework Preset: Create React App
Root Directory: frontend
Build Command: npm run build
Output Directory: build
```

4. **Add environment variable for API URL:**

```env
REACT_APP_API_URL=https://your-backend-name.railway.app
```

5. **Deploy**

**Frontend:** `https://your-app-name.vercel.app`
**Backend:** `https://your-backend-name.railway.app`

---

## 🎨 Option 4: Netlify (Frontend) + Railway (Backend)

### Step 1: Deploy Backend on Railway

Follow the same steps as Option 3 for Railway backend.

### Step 2: Deploy Frontend on Netlify

1. **Go to [Netlify.com](https://netlify.com)** and sign up with GitHub
2. **Click "New site from Git"**
3. **Connect your repository**
4. **Configure build settings:**

```
Base directory: frontend
Build command: npm run build
Publish directory: build
```

5. **Add environment variable:**

```env
REACT_APP_API_URL=https://your-backend-name.railway.app
```

6. **Deploy**

**Frontend:** `https://your-app-name.netlify.app`
**Backend:** `https://your-backend-name.railway.app`

---

## 📄 Option 5: GitHub Pages (Frontend) + Railway (Backend)

### Step 1: Deploy Backend on Railway

Follow the same steps as Option 3 for Railway backend.

### Step 2: Deploy Frontend on GitHub Pages

1. **Update your `frontend/package.json`:**

```json
{
  "homepage": "https://subhra033.github.io/veriky-ai-kyc",
  "scripts": {
    "predeploy": "npm run build",
    "deploy": "gh-pages -d build"
  }
}
```

2. **Install gh-pages:**

```bash
cd frontend
npm install --save-dev gh-pages
```

3. **Deploy:**

```bash
npm run deploy
```

4. **Configure GitHub Pages:**
   - Go to your repository settings
   - Scroll to "GitHub Pages"
   - Select "gh-pages" branch as source

**Frontend:** `https://subhra033.github.io/veriky-ai-kyc`
**Backend:** `https://your-backend-name.railway.app`

---

## 🔧 Configuration for Split Deployments

When using split deployments (frontend + backend), you need to update the API URL:

### Update Frontend API Configuration

In `frontend/src/stores/authStore.js` and other API calls, update the base URL:

```javascript
// Change from
const API_BASE_URL = 'http://localhost:5001/api';

// To
const API_BASE_URL = process.env.REACT_APP_API_URL + '/api';
```

### Environment Variables for Frontend

Add to your frontend environment:

```env
REACT_APP_API_URL=https://your-backend-url.com
```

---

## 🆓 Free Tier Limits

### Render.com
- ✅ 750 hours/month (enough for 24/7)
- ✅ 512 MB RAM
- ✅ Shared CPU

### Railway.app
- ✅ $5 credit monthly
- ✅ 512 MB RAM
- ✅ Shared CPU

### Vercel
- ✅ Unlimited deployments
- ✅ 100 GB bandwidth
- ✅ 100 GB storage

### Netlify
- ✅ 100 GB bandwidth
- ✅ 300 build minutes
- ✅ Custom domains

### GitHub Pages
- ✅ Unlimited bandwidth
- ✅ 1 GB storage
- ✅ Custom domains

---

## 🚨 Important Notes

### 1. **Database Persistence**
- Render and Railway provide persistent storage
- For split deployments, use Railway's database service

### 2. **File Uploads**
- Free tiers have limited storage
- Consider using cloud storage (AWS S3, Cloudinary) for production

### 3. **Environment Variables**
- Never commit sensitive data to GitHub
- Use platform-specific environment variable systems

### 4. **Custom Domains**
- All platforms support custom domains
- SSL certificates are automatically provided

---

## 🎯 Quick Start - Render.com (Recommended)

**Fastest way to get your app live:**

1. **Fork or push your repo to GitHub**
2. **Go to [Render.com](https://render.com)**
3. **Sign up with GitHub**
4. **Click "New Web Service"**
5. **Connect your repository**
6. **Add environment variables**
7. **Deploy!**

**Your app will be live in 5 minutes!** 🚀

---

## 📞 Need Help?

- **Render Support:** [docs.render.com](https://docs.render.com)
- **Railway Support:** [docs.railway.app](https://docs.railway.app)
- **Vercel Support:** [vercel.com/docs](https://vercel.com/docs)
- **Netlify Support:** [docs.netlify.com](https://docs.netlify.com)

**All these options are completely FREE and will keep your VeriKYC AI app running 24/7!** ✨ 