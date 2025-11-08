import { useState } from 'react'
import './PlayerSetup.css'

const PlayerSetup = ({ onStartGame }) => {
  const defaultNames = ['Alice', 'Bob', 'Charlie', 'Diana', 'Emma', 'Frank', 'Grace', 'Henry']
  const [numPlayers, setNumPlayers] = useState(8)
  const [playerNames, setPlayerNames] = useState([...defaultNames])
  const [error, setError] = useState('')

  const handleNumPlayersChange = (e) => {
    const num = parseInt(e.target.value)
    setNumPlayers(num)
    
    // Adjust playerNames array
    const newNames = [...playerNames]
    if (num > playerNames.length) {
      // Add empty strings for new players (or default names if available)
      while (newNames.length < num) {
        const index = newNames.length
        newNames.push(index < defaultNames.length ? defaultNames[index] : '')
      }
    } else {
      // Trim array
      newNames.length = num
    }
    setPlayerNames(newNames)
  }

  const handleNameChange = (index, value) => {
    const newNames = [...playerNames]
    newNames[index] = value
    setPlayerNames(newNames)
  }

  const handleStartGame = async () => {
    // Validate
    const filledNames = playerNames.filter(name => name.trim() !== '')
    if (filledNames.length !== numPlayers) {
      setError('Please fill in all player names')
      return
    }

    const trimmedNames = playerNames.map(name => name.trim())
    const uniqueNames = new Set(trimmedNames)
    if (uniqueNames.size !== trimmedNames.length) {
      setError('All player names must be unique')
      return
    }

    try {
      // Create game in backend
      const gameResponse = await fetch('http://localhost:3001/games', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          players: trimmedNames,
          createdAt: new Date().toISOString(),
          status: 'active'
        }),
      })

      if (!gameResponse.ok) {
        throw new Error('Failed to create game')
      }

      const game = await gameResponse.json()

      // Initialize empty rounds with delays to avoid overwhelming JSON Server
      const rounds = []
      for (let roundNum = 1; roundNum <= 13; roundNum++) {
        const roundData = {
          gameId: game.id,
          roundNumber: roundNum,
          bids: {},
          actual: {},
          scores: {}
        }
        
        // Initialize empty data for each player
        trimmedNames.forEach(name => {
          roundData.bids[name] = null
          roundData.actual[name] = null
          roundData.scores[name] = null
        })

        // Retry logic for failed requests
        let retries = 3
        let round = null
        
        while (retries > 0 && !round) {
          try {
            const roundResponse = await fetch('http://localhost:3001/rounds', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(roundData),
            })

            if (!roundResponse.ok) {
              throw new Error('Failed to create round')
            }

            round = await roundResponse.json()
          } catch (err) {
            retries--
            if (retries === 0) {
              throw new Error(`Failed to create round ${roundNum} after 3 attempts`)
            }
            // Wait longer before retry
            await new Promise(resolve => setTimeout(resolve, 200))
          }
        }
        
        rounds.push(round)
        
        // Longer delay to prevent overwhelming JSON Server during reloads
        if (roundNum < 13) {
          await new Promise(resolve => setTimeout(resolve, 150))
        }
      }

      onStartGame({ ...game, rounds })
    } catch (err) {
      setError('Failed to start game. Please make sure JSON Server is running on port 3001.')
      console.error(err)
    }
  }

  return (
    <div className="player-setup">
      <div className="setup-card">
        <h2>Setup New Game</h2>
        
        <div className="form-group">
          <label htmlFor="numPlayers">Number of Players (4-15)</label>
          <input
            type="number"
            id="numPlayers"
            min="4"
            max="15"
            value={numPlayers}
            onChange={handleNumPlayersChange}
            className="number-input"
          />
        </div>

        <div className="players-list">
          <h3>Player Names</h3>
          {playerNames.map((name, index) => (
            <div key={index} className="player-input-group">
              <label htmlFor={`player-${index}`}>Player {index + 1}</label>
              <input
                type="text"
                id={`player-${index}`}
                value={name}
                onChange={(e) => handleNameChange(index, e.target.value)}
                placeholder={`Enter name for Player ${index + 1}`}
                className="text-input"
              />
            </div>
          ))}
        </div>

        {error && <div className="error-message">{error}</div>}

        <button onClick={handleStartGame} className="start-button">
          Start Game
        </button>
      </div>
    </div>
  )
}

export default PlayerSetup

