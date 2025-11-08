# 🎴 Frenchbid Scorecard

A beautiful and interactive scorecard application for tracking French Bid card game scores with 52 cards.

## Features

✨ **Modern UI** - Elegant design with animated playing card suits and icons  
🎯 **Smart Validation** - Real-time validation of bids and scores  
🎮 **Player Management** - Support for 4-15 players with fun emoji avatars  
🏆 **Winner Tracking** - Automatic winner calculation and podium display  
⚡ **Elimination System** - Automatic player elimination based on scores  
📊 **Complete History** - Track all rounds and cumulative scores  
🎨 **Responsive Design** - Works great on desktop and mobile  

## Game Rules

- **13 Rounds** - Each game consists of exactly 13 rounds
- **Scoring:**
  - Bid 0 and get 0 → Score = Round number
  - Bid > 0 and match exactly → Score = Bid × 2
  - Miss your bid → Score = -(difference)
- **Bidding:** Total bids cannot equal the round number
- **Tricks:** Total tricks won must equal the round number
- **Elimination:** When >4 players, lowest scorer eliminated at specific rounds

## Local Development

### Prerequisites
- Node.js 18+ (recommend upgrading to Node 20+ for best Vite performance)

### Setup
\`\`\`bash
# Install dependencies
npm install
cd french-bid-game && npm install && cd ..

# Run development server (JSON Server + Vite)
npm run dev
\`\`\`

The app will be available at:
- Frontend: http://localhost:5174
- Backend: http://localhost:3001

## Deployment

### Deploy to Vercel (Recommended)

1. **Install Vercel CLI**
\`\`\`bash
npm install -g vercel
\`\`\`

2. **Login to Vercel**
\`\`\`bash
vercel login
\`\`\`

3. **Deploy**
\`\`\`bash
vercel
\`\`\`

4. **Production Deploy**
\`\`\`bash
vercel --prod
\`\`\`

### Deploy Frontend to Netlify

1. Build the client:
\`\`\`bash
cd french-bid-game
npm run build
\`\`\`

2. Deploy the `french-bid-game/dist` folder to Netlify

### Environment Variables

For production, update the API endpoint in `french-bid-game/src/components/PlayerSetup.jsx` and `french-bid-game/src/components/GameBoard.jsx`:

Replace `http://localhost:3001` with your production API URL.

## Tech Stack

- **Frontend:** React 18, Vite
- **Backend:** JSON Server (development), Vercel Serverless Functions (production)
- **Styling:** CSS3 with modern gradients and animations
- **Icons:** Unicode card suits and emojis

## Project Structure

\`\`\`
french-bid-scorecard/
├── french-bid-game/     # React frontend
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── App.jsx      # Main app component
│   │   └── main.jsx     # Entry point
│   └── dist/            # Production build
├── api/                 # Serverless functions for deployment
├── db.json             # Local development database
└── package.json        # Root package.json
\`\`\`

## Contributing

This is a personal project, but suggestions and improvements are welcome!

## License

MIT

---

**Built with ♥ for Card Game Enthusiasts** 🎴

© 2025 Frenchbid Scorecard
