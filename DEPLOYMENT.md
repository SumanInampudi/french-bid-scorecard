# 🚀 Deployment Guide for Frenchbid Scorecard

## Quick Deploy Options

### Option 1: Vercel (Easiest - Full Stack)

Vercel is the **recommended** option as it handles both frontend and backend seamlessly.

#### Steps:

1. **Install Vercel CLI**
\`\`\`bash
npm install -g vercel
\`\`\`

2. **Login**
\`\`\`bash
vercel login
\`\`\`

3. **Update API URLs**

Update the fetch URLs in your React components to use relative paths:
- In `french-bid-game/src/components/PlayerSetup.jsx`: Change `http://localhost:3001` to `/api`
- In `french-bid-game/src/components/GameBoard.jsx`: Change `http://localhost:3001` to `/api`

4. **Add build script to french-bid-game package.json**

Make sure `french-bid-game/package.json` has:
\`\`\`json
{
  "scripts": {
    "build": "vite build",
    "vercel-build": "npm run build"
  }
}
\`\`\`

5. **Deploy**
\`\`\`bash
# Test deployment
vercel

# Production deployment
vercel --prod
\`\`\`

6. **Done!** Vercel will give you a URL like: `https://your-app.vercel.app`

---

### Option 2: Netlify (Frontend) + Backend Service

#### Frontend (Netlify):

1. **Build the app**
\`\`\`bash
cd french-bid-game
npm run build
\`\`\`

2. **Deploy to Netlify**
   - Go to https://app.netlify.com
   - Drag and drop the `french-bid-game/dist` folder
   - Or use Netlify CLI:
\`\`\`bash
npm install -g netlify-cli
netlify deploy --prod --dir=client/dist
\`\`\`

#### Backend Options:

**Option A: Vercel Serverless Functions**
- Deploy the `/api` folder separately to Vercel

**Option B: Railway.app**
- Deploy JSON Server as a service on Railway
- Update frontend API URLs to your Railway URL

**Option C: Use a Database Service (Supabase/Firebase)**
- Set up Supabase/Firebase
- Replace fetch calls with their SDK

---

### Option 3: GitHub Pages (Frontend Only)

⚠️ GitHub Pages only hosts static sites, so you'll need a separate backend.

1. **Update vite.config.js**
\`\`\`javascript
export default defineConfig({
  base: '/french-bid-scorecard/',  // Replace with your repo name
  // ...rest of config
})
\`\`\`

2. **Build and deploy**
\`\`\`bash
cd french-bid-game
npm run build
# Deploy the dist folder to gh-pages branch
\`\`\`

---

## Important: Update API URLs for Production

### Before deployment, update these files:

**client/src/components/PlayerSetup.jsx**
\`\`\`javascript
// Change from:
const response = await fetch('http://localhost:3001/games')
const response = await fetch('http://localhost:3001/rounds')

// To:
const response = await fetch('/api/games')
const response = await fetch('/api/rounds')
\`\`\`

**client/src/components/GameBoard.jsx**
\`\`\`javascript
// Change from:
const response = await fetch(\`http://localhost:3001/rounds?gameId=\${game.id}\`)
await fetch(\`http://localhost:3001/rounds/\${round.id}\`, {...})

// To:
const response = await fetch(\`/api/rounds?gameId=\${game.id}\`)
await fetch(\`/api/rounds/\${round.id}\`, {...})
\`\`\`

**client/src/App.jsx**
\`\`\`javascript
// Change from:
const response = await fetch('http://localhost:3001/games')

// To:
const response = await fetch('/api/games')
\`\`\`

---

## Post-Deployment Checklist

- [ ] App loads without errors
- [ ] Can create a new game
- [ ] Can enter bids and scores
- [ ] Validation works correctly
- [ ] Round navigation works
- [ ] Winner announcement shows at the end
- [ ] Elimination system works (for >4 players)
- [ ] All icons and styling display correctly

---

## Troubleshooting

### Issue: API calls fail
**Solution:** Make sure you've updated all fetch URLs from `localhost:3001` to `/api`

### Issue: 404 on page refresh
**Solution:** Configure your hosting provider to serve `index.html` for all routes

### Issue: Styles not loading
**Solution:** Check that the `base` path in `vite.config.js` matches your deployment path

### Issue: Data doesn't persist
**Solution:** The in-memory backend resets on each deployment. Consider using:
- Supabase (PostgreSQL)
- Firebase Firestore
- MongoDB Atlas
- Any persistent database service

---

## Production Database (Optional Enhancement)

For persistent data storage, consider integrating:

### Supabase (Recommended)
1. Create account at https://supabase.com
2. Create a new project
3. Create tables for `games` and `rounds`
4. Use Supabase client library in your React app

### Firebase
1. Create project at https://firebase.google.com
2. Set up Firestore database
3. Replace fetch calls with Firebase SDK

---

**Need Help?** Check the main README.md for more information!

