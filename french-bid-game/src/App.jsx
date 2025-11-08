import { useState } from 'react'
import './App.css'
import PlayerSetup from './components/PlayerSetup'
import GameBoard from './components/GameBoard'

function App() {
  const [gameStarted, setGameStarted] = useState(false)
  const [currentGame, setCurrentGame] = useState(null)

  const handleStartGame = (gameData) => {
    setCurrentGame(gameData)
    setGameStarted(true)
  }

  const handleNewGame = () => {
    setGameStarted(false)
    setCurrentGame(null)
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <div className="card-suits">
            <span className="suit spade">♠</span>
            <span className="suit heart">♥</span>
          </div>
          <h1 className="app-title">Frenchbid Scorecard</h1>
          <div className="card-suits">
            <span className="suit diamond">♦</span>
            <span className="suit club">♣</span>
          </div>
        </div>
        <div className="header-tagline">52 Card Bidding Game Tracker</div>
      </header>
      
      {!gameStarted ? (
        <PlayerSetup onStartGame={handleStartGame} />
      ) : (
        <GameBoard game={currentGame} onNewGame={handleNewGame} />
      )}
      
      <footer className="app-footer">
        <div className="footer-content">
          <p>© 2025 Frenchbid Scorecard • Built with ♥ for Card Game Enthusiasts</p>
          <div className="footer-icons">
            <span>♠</span> <span>♥</span> <span>♦</span> <span>♣</span>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default App
