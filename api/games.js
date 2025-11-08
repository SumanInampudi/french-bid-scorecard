// Simple in-memory storage for Vercel deployment
// Note: This resets on each deployment. For persistent data, use a database service.

let games = [];
let rounds = [];
let nextGameId = 1;
let nextRoundId = 1;

export default function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const { pathname } = new URL(req.url, `http://${req.headers.host}`);
  
  // Handle /api/games
  if (pathname === '/api/games') {
    if (req.method === 'GET') {
      res.status(200).json(games);
    } else if (req.method === 'POST') {
      const game = {
        ...req.body,
        id: nextGameId++,
        createdAt: new Date().toISOString(),
        status: 'active'
      };
      games.push(game);
      res.status(201).json(game);
    } else {
      res.status(405).json({ error: 'Method not allowed' });
    }
  }
  // Handle /api/rounds
  else if (pathname === '/api/rounds') {
    if (req.method === 'GET') {
      const gameId = req.query.gameId;
      if (gameId) {
        const filteredRounds = rounds.filter(r => r.gameId === parseInt(gameId));
        res.status(200).json(filteredRounds);
      } else {
        res.status(200).json(rounds);
      }
    } else if (req.method === 'POST') {
      const round = {
        ...req.body,
        id: nextRoundId++
      };
      rounds.push(round);
      res.status(201).json(round);
    } else {
      res.status(405).json({ error: 'Method not allowed' });
    }
  }
  // Handle /api/rounds/:id
  else if (pathname.match(/^\/api\/rounds\/\d+$/)) {
    const id = parseInt(pathname.split('/')[3]);
    const roundIndex = rounds.findIndex(r => r.id === id);
    
    if (req.method === 'GET') {
      if (roundIndex !== -1) {
        res.status(200).json(rounds[roundIndex]);
      } else {
        res.status(404).json({ error: 'Round not found' });
      }
    } else if (req.method === 'PATCH') {
      if (roundIndex !== -1) {
        rounds[roundIndex] = { ...rounds[roundIndex], ...req.body };
        res.status(200).json(rounds[roundIndex]);
      } else {
        res.status(404).json({ error: 'Round not found' });
      }
    } else if (req.method === 'DELETE') {
      if (roundIndex !== -1) {
        rounds.splice(roundIndex, 1);
        res.status(204).end();
      } else {
        res.status(404).json({ error: 'Round not found' });
      }
    } else {
      res.status(405).json({ error: 'Method not allowed' });
    }
  } else {
    res.status(404).json({ error: 'Not found' });
  }
}

