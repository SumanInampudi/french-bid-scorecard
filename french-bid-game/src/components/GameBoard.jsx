import { useState, useEffect, useRef } from 'react'
import './GameBoard.css'

const GameBoard = ({ game, onNewGame }) => {
  const [rounds, setRounds] = useState(game.rounds || [])
  const [currentRound, setCurrentRound] = useState(1)
  const [validationMessage, setValidationMessage] = useState('')
  const [eliminatedPlayers, setEliminatedPlayers] = useState([])
  const [eliminationAnnouncements, setEliminationAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)
  const inputRefs = useRef({})
  const eliminationTimerRef = useRef(null)
  
  // Fun player icons - rotate through these emojis
  const playerIcons = ['🤠', '🤓', '🥳', '😎', '🤩', '🧐', '🤡', '👻', '🦸', '🧙', '🦹', '🦊', '🦁', '🐯', '🐻']
  const getPlayerIcon = (playerName) => {
    const index = game.players.indexOf(playerName)
    return playerIcons[index % playerIcons.length]
  }
  
  // Calculate elimination rounds - one per extra player beyond 4
  const calculateEliminationRounds = () => {
    if (game.players.length <= 4) return []
    const playersToEliminate = game.players.length - 4
    const rounds = []
    for (let i = 0; i < playersToEliminate; i++) {
      const remainingPlayers = game.players.length - i
      const round = Math.floor(52 / remainingPlayers)
      rounds.push(round)
    }
    return rounds
  }
  
  const eliminationRounds = calculateEliminationRounds()
  const hasElimination = eliminationRounds.length > 0
  const nextEliminationRound = eliminationRounds.find(r => r > 0 && eliminatedPlayers.length < eliminationRounds.length) || null

  useEffect(() => {
    loadRounds()
  }, [])

  useEffect(() => {
    validateCurrentRound()
  }, [rounds, currentRound])

  useEffect(() => {
    if (hasElimination && eliminationRounds.includes(currentRound)) {
      checkForElimination(currentRound)
    }
  }, [rounds, currentRound, eliminatedPlayers])

  const loadRounds = async () => {
    try {
      const response = await fetch(`http://localhost:3001/rounds?gameId=${game.id}`)
      const data = await response.json()
      setRounds(data.sort((a, b) => a.roundNumber - b.roundNumber))
    } catch (err) {
      console.error('Failed to load rounds:', err)
    } finally {
      setLoading(false)
    }
  }

  const calculateScore = (bid, actual, roundNumber) => {
    if (bid === null || actual === null) return null
    
    const bidNum = parseInt(bid)
    const actualNum = parseInt(actual)
    
    // Rule: Bid 0 and get 0 → score = round number
    if (bidNum === 0 && actualNum === 0) {
      return roundNumber
    }
    
    // Rule: Win (bid = actual and bid > 0) → score = double the bid
    if (bidNum > 0 && bidNum === actualNum) {
      return bidNum * 2
    }
    
    // Rule: Lose (bid ≠ actual) → score = -(difference)
    return -(Math.abs(bidNum - actualNum))
  }

  const getTotalBids = (roundIndex) => {
    const round = rounds[roundIndex]
    if (!round) return 0
    
    // Only count active (non-eliminated) players
    const activePlayers = getActivePlayers()
    return activePlayers.reduce((sum, player) => {
      const bid = round.bids[player]
      return sum + (bid === null ? 0 : parseInt(bid))
    }, 0)
  }

  const getTotalActual = (roundIndex) => {
    const round = rounds[roundIndex]
    if (!round) return 0
    
    // Only count active (non-eliminated) players
    const activePlayers = getActivePlayers()
    return activePlayers.reduce((sum, player) => {
      const actual = round.actual[player]
      return sum + (actual === null ? 0 : parseInt(actual))
    }, 0)
  }

  // Get cumulative score for a player up to a specific round
  const getCumulativeScore = (playerName, upToRound) => {
    return rounds.slice(0, upToRound).reduce((total, round) => {
      const score = round.scores[playerName]
      return total + (score !== null ? score : 0)
    }, 0)
  }

  // Get active players (non-eliminated)
  const getActivePlayers = () => {
    return game.players.filter(p => !eliminatedPlayers.includes(p))
  }

  // Check if a round is complete (all bids and actuals filled for active players)
  const isRoundComplete = (roundNumber) => {
    const round = rounds.find(r => r.roundNumber === roundNumber)
    if (!round) return false
    
    const activePlayers = getActivePlayers()
    const allBidsFilled = activePlayers.every(p => round.bids[p] !== null)
    const allActualsFilled = activePlayers.every(p => round.actual[p] !== null)
    
    return allBidsFilled && allActualsFilled
  }

  // Check if round is complete and handle elimination
  const checkForElimination = async (roundNumber) => {
    if (!hasElimination) return
    
    // Find which elimination this is
    const eliminationIndex = eliminationRounds.indexOf(roundNumber)
    if (eliminationIndex === -1) return
    if (eliminatedPlayers.length > eliminationIndex) return // Already eliminated for this round
    
    // Check if all active players have completed this round
    const round = rounds.find(r => r.roundNumber === roundNumber)
    if (!round) return
    
    const activePlayers = getActivePlayers()
    const allComplete = activePlayers.every(p => round.scores[p] !== null)
    if (!allComplete) return
    
    // Calculate cumulative scores for active players only
    const playerScores = activePlayers.map(player => ({
      name: player,
      score: getCumulativeScore(player, roundNumber)
    }))
    
    // Find player(s) with lowest score
    const minScore = Math.min(...playerScores.map(p => p.score))
    const lowestPlayers = playerScores.filter(p => p.score === minScore)
    
    // If tie, show tiebreaker message (will need manual resolution or tiebreaker round)
    if (lowestPlayers.length > 1) {
      setValidationMessage(`🔥 TIE! ${lowestPlayers.map(p => p.name).join(' & ')} tied with ${minScore} points. Play a tiebreaker round to decide elimination!`)
      return
    }
    
    // Eliminate the player with lowest score
    if (lowestPlayers.length === 1) {
      const eliminatedPlayer = lowestPlayers[0].name
      setEliminatedPlayers([...eliminatedPlayers, eliminatedPlayer])
      
      // Add elimination announcement that will auto-dismiss
      const announcement = {
        id: Date.now(),
        player: eliminatedPlayer,
        round: roundNumber,
        remaining: activePlayers.length - 1
      }
      setEliminationAnnouncements(prev => [...prev, announcement])
      
      // Auto-dismiss after 5 seconds
      setTimeout(() => {
        setEliminationAnnouncements(prev => prev.filter(a => a.id !== announcement.id))
      }, 5000)
    }
  }

  const validateCurrentRound = () => {
    const roundIndex = currentRound - 1
    const totalBids = getTotalBids(roundIndex)
    const totalActual = getTotalActual(roundIndex)
    const activePlayers = getActivePlayers()
    const filledBids = rounds[roundIndex] ? activePlayers.filter(p => rounds[roundIndex].bids[p] !== null).length : 0
    const filledActual = rounds[roundIndex] ? activePlayers.filter(p => rounds[roundIndex].actual[p] !== null).length : 0
    
    // Show overbid message as soon as total bids exceeds round number
    if (filledBids > 0 && totalBids > currentRound) {
      setValidationMessage(`ℹ️ Overbid - Total bids: ${totalBids} (Round: ${currentRound})`)
      return
    }
    
    // Show invalid/underbid message when all active players have entered bids
    if (filledBids === activePlayers.length) {
      if (totalBids === currentRound) {
        setValidationMessage(`❌ Invalid! Total bids (${totalBids}) cannot equal round number (${currentRound})`)
        return
      } else if (totalBids < currentRound) {
        setValidationMessage(`ℹ️ Underbid - Total bids: ${totalBids} (Round: ${currentRound})`)
        return
      }
    }
    
    // Validate total actual tricks equals round number if all active players have entered
    if (filledActual === activePlayers.length) {
      if (totalActual !== currentRound) {
        setValidationMessage(`❌ ERROR! Total got (${totalActual}) MUST equal round number (${currentRound})`)
        return
      }
    }
    
    setValidationMessage('')
  }

  const getLastPlayerForbiddenBid = (roundIndex, playerIndex) => {
    const round = rounds[roundIndex]
    if (!round) return null
    
    const activePlayers = getActivePlayers()
    const currentPlayer = game.players[playerIndex]
    if (!activePlayers.includes(currentPlayer)) return null
    
    // Count how many active players have filled their bids (excluding current player)
    const filledBids = activePlayers.filter(p => 
      p !== currentPlayer && round.bids[p] !== null
    ).length
    
    // This player is the last active one to bid if all others have filled theirs
    const isLastPlayer = filledBids === activePlayers.length - 1 && round.bids[currentPlayer] === null
    
    if (isLastPlayer) {
      const currentTotal = getTotalBids(roundIndex)
      const forbiddenBid = round.roundNumber - currentTotal
      if (forbiddenBid >= 0 && forbiddenBid <= round.roundNumber) {
        return forbiddenBid
      }
    }
    
    return null
  }

  const getLastPlayerRequiredActual = (roundIndex, playerIndex) => {
    const round = rounds[roundIndex]
    if (!round) return null
    
    const activePlayers = getActivePlayers()
    const currentPlayer = game.players[playerIndex]
    if (!activePlayers.includes(currentPlayer)) return null
    
    // Count how many active players have filled their actual (excluding current player)
    const filledActual = activePlayers.filter(p => 
      p !== currentPlayer && round.actual[p] !== null
    ).length
    
    // This player is the last active one to enter actual if all others have filled theirs
    const isLastPlayer = filledActual === activePlayers.length - 1 && round.actual[currentPlayer] === null
    
    if (isLastPlayer) {
      const currentTotal = getTotalActual(roundIndex)
      const requiredActual = round.roundNumber - currentTotal
      if (requiredActual >= 0 && requiredActual <= round.roundNumber) {
        return requiredActual
      }
    }
    
    return null
  }

  const handleBidChange = async (roundIndex, playerName, value) => {
    const round = rounds[roundIndex]
    
    // Validate that bid cannot exceed round number
    if (value !== '' && parseInt(value) > round.roundNumber) {
      // Don't save if exceeds round number
      return
    }
    
    // Check if this would be a forbidden bid for the last player
    if (value !== '') {
      const playerIndex = game.players.indexOf(playerName)
      const activePlayers = getActivePlayers()
      
      // Count how many active players have filled their bids (excluding current player)
      const filledBids = activePlayers.filter(p => 
        p !== playerName && round.bids[p] !== null
      ).length
      
      // Check if this player is the last active one to bid
      // (all other active players have already entered their bids)
      const isLastPlayer = filledBids === activePlayers.length - 1
      
      if (isLastPlayer) {
        const currentTotal = activePlayers
          .filter(p => p !== playerName)
          .reduce((sum, p) => sum + (round.bids[p] === null ? 0 : parseInt(round.bids[p])), 0)
        
        const forbiddenBid = round.roundNumber - currentTotal
        
        // Prevent saving the forbidden bid
        if (parseInt(value) === forbiddenBid) {
          return // Don't save - this would make total equal round number
        }
      }
    }
    
    const updatedBids = { ...round.bids, [playerName]: value === '' ? null : parseInt(value) }
    
    try {
      const response = await fetch(`http://localhost:3001/rounds/${round.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bids: updatedBids
        }),
      })

      if (response.ok) {
        await loadRounds()
      }
    } catch (err) {
      console.error('Failed to update bid:', err)
    }
  }

  const handleActualChange = async (roundIndex, playerName, value) => {
    const round = rounds[roundIndex]
    
    // Validate that actual tricks cannot exceed round number
    if (value !== '' && parseInt(value) > round.roundNumber) {
      return
    }
    
    const activePlayers = getActivePlayers()
    
    // Check if this is the last active player entering actual
    const filledActual = activePlayers.filter(p => p !== playerName && round.actual[p] !== null).length
    const isLastPlayer = filledActual === activePlayers.length - 1
    
    if (isLastPlayer && value !== '') {
      // Calculate the required value for last active player
      const totalOthers = activePlayers.reduce((sum, player) => {
        if (player === playerName) return sum
        const actual = round.actual[player]
        return sum + (actual === null ? 0 : parseInt(actual))
      }, 0)
      
      const requiredValue = round.roundNumber - totalOthers
      
      // Only allow the exact required value for last player
      if (parseInt(value) !== requiredValue) {
        return
      }
    }
    
    // Calculate total actual tricks including the new value (only active players)
    const totalActualWithNewValue = activePlayers.reduce((sum, player) => {
      if (player === playerName) {
        return sum + (value === '' ? 0 : parseInt(value))
      }
      const actual = round.actual[player]
      return sum + (actual === null ? 0 : parseInt(actual))
    }, 0)
    
    // Validate that total actual tricks cannot exceed round number
    if (totalActualWithNewValue > round.roundNumber) {
      return
    }
    
    const updatedActual = { ...round.actual, [playerName]: value === '' ? null : parseInt(value) }
    
    const updatedScores = { ...round.scores }
    if (round.bids[playerName] !== null && updatedActual[playerName] !== null) {
      updatedScores[playerName] = calculateScore(
        round.bids[playerName],
        updatedActual[playerName],
        round.roundNumber
      )
    } else {
      updatedScores[playerName] = null
    }

    try {
      const response = await fetch(`http://localhost:3001/rounds/${round.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          actual: updatedActual,
          scores: updatedScores
        }),
      })

      if (response.ok) {
        await loadRounds()
      }
    } catch (err) {
      console.error('Failed to update actual:', err)
    }
  }

  const handleKeyDown = (e, roundIndex, playerIndex, type) => {
    if (e.key === 'Enter' || (e.key === 'Tab' && !e.shiftKey)) {
      e.preventDefault()
      const players = game.players
      
      // If in bid column, move to next player's bid
      if (type === 'bid') {
        const nextPlayerIndex = playerIndex + 1
        if (nextPlayerIndex < players.length) {
          const nextPlayer = players[nextPlayerIndex]
          const refKey = `bid-${roundIndex}-${nextPlayer}`
          focusInput(refKey)
        } else {
          // Move to first player's actual input
          const firstPlayer = players[0]
          const refKey = `actual-${roundIndex}-${firstPlayer}`
          focusInput(refKey)
        }
      } 
      // If in actual column, move to next player's actual
      else if (type === 'actual') {
        const nextPlayerIndex = playerIndex + 1
        if (nextPlayerIndex < players.length) {
          const nextPlayer = players[nextPlayerIndex]
          const refKey = `actual-${roundIndex}-${nextPlayer}`
          focusInput(refKey)
        }
      }
    } else if (e.key === 'Tab' && e.shiftKey) {
      e.preventDefault()
      const players = game.players
      
      // Shift+Tab: go backwards
      if (type === 'bid') {
        const prevPlayerIndex = playerIndex - 1
        if (prevPlayerIndex >= 0) {
          const prevPlayer = players[prevPlayerIndex]
          const refKey = `bid-${roundIndex}-${prevPlayer}`
          focusInput(refKey)
        }
      } else if (type === 'actual') {
        const prevPlayerIndex = playerIndex - 1
        if (prevPlayerIndex >= 0) {
          const prevPlayer = players[prevPlayerIndex]
          const refKey = `actual-${roundIndex}-${prevPlayer}`
          focusInput(refKey)
        } else {
          // Go back to last bid
          const lastPlayer = players[players.length - 1]
          const refKey = `bid-${roundIndex}-${lastPlayer}`
          focusInput(refKey)
        }
      }
    }
  }

  const focusInput = (refKey) => {
    setTimeout(() => {
      if (inputRefs.current[refKey]) {
        inputRefs.current[refKey].focus()
        inputRefs.current[refKey].select()
      }
    }, 50)
  }

  const calculateCumulativeScore = (playerName) => {
    let total = 0
    for (let i = 0; i < rounds.length; i++) {
      if (rounds[i] && rounds[i].scores[playerName] !== null) {
        total += rounds[i].scores[playerName]
      }
    }
    return total
  }

  const getLeaderboard = () => {
    const scores = game.players.map(player => ({
      name: player,
      score: calculateCumulativeScore(player)
    }))
    
    scores.sort((a, b) => b.score - a.score)
    return scores
  }

  const isGameComplete = () => {
    return rounds.every(round => 
      game.players.every(player => round.scores[player] !== null)
    )
  }

  const leaderboard = getLeaderboard()
  const currentRoundData = rounds[currentRound - 1]
  const totalBids = getTotalBids(currentRound - 1)
  const totalActual = getTotalActual(currentRound - 1)

  if (loading || rounds.length === 0) {
    return (
      <div className="game-container">
        <div className="loading">Loading game...</div>
      </div>
    )
  }

  return (
    <div className="game-container">
      {/* Top Bar */}
      <div className="top-bar">
        <div className="game-title">
          <h1>🎴 French Bid Scorecard</h1>
          <div className="round-indicator">
            Round <span className="round-num">{currentRound}</span> of 13
          </div>
        </div>
        <button onClick={onNewGame} className="btn-new">
          🔄 New Game
        </button>
      </div>

      {/* Winner Announcement - Only show when all 13 rounds complete */}
      {isGameComplete() && (
        <div className="winner-bar">
          🎉 <strong>{leaderboard[0].name} {getPlayerIcon(leaderboard[0].name)}</strong> wins with {leaderboard[0].score} points! 🎉
          <div className="winner-podium">
            {leaderboard.slice(0, 3).map((player, idx) => (
              <div key={player.name} className={`podium-${idx + 1}`}>
                {idx === 0 && '🥇'} {idx === 1 && '🥈'} {idx === 2 && '🥉'} {player.name} {getPlayerIcon(player.name)}: {player.score}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Elimination Info */}
      {hasElimination && eliminatedPlayers.length < eliminationRounds.length && (
        <div className="elimination-info">
          ⚠️ <strong>Elimination Rounds: {eliminationRounds.join(', ')}</strong> | Lowest scorer eliminated each round | {eliminatedPlayers.length} of {eliminationRounds.length} eliminated
        </div>
      )}

      {/* Elimination Announcements - Auto-dismiss after 5 seconds */}
      {eliminationAnnouncements.map(announcement => (
        <div key={announcement.id} className="elimination-announcement">
          ❌ <strong>{announcement.player} {getPlayerIcon(announcement.player)}</strong> eliminated after Round {announcement.round}! ({announcement.remaining} players remaining)
        </div>
      ))}

      {/* Round Tabs */}
      <div className="rounds-bar">
        <button 
          onClick={() => setCurrentRound(Math.max(1, currentRound - 1))}
          disabled={currentRound === 1}
          className="nav-arrow"
        >
          ◀
        </button>
        
        <div className="rounds-tabs">
          {rounds.map((round, idx) => {
            const roundNum = idx + 1
            const isComplete = isRoundComplete(roundNum)
            const isActive = currentRound === roundNum
            return (
              <button
                key={round.id}
                className={`r-tab ${isActive ? 'active' : ''} ${isComplete ? 'done' : ''}`}
                onClick={() => setCurrentRound(roundNum)}
              >
                {roundNum} {isComplete && '✓'}
              </button>
            )
          })}
        </div>
        
        <button 
          onClick={() => setCurrentRound(Math.min(13, currentRound + 1))}
          disabled={currentRound === 13}
          className="nav-arrow"
        >
          ▶
        </button>
      </div>

      {/* Main Grid Layout */}
      <div className="main-grid">
        {/* Entry Panel */}
        <div className="entry-panel">
          <div className="panel-header">
            <div className="panel-header-top">
              <h3>📝 Round {currentRound} Entry</h3>
              {currentRound < 13 && isRoundComplete(currentRound) && (
                <button 
                  onClick={() => setCurrentRound(currentRound + 1)}
                  className="btn-next-round"
                  title="Go to next round"
                >
                  Next Round ▶
                </button>
              )}
            </div>
            <div className="round-stats">
              <div className="stat-item">
                <span className="stat-label">Total Bids:</span>
                <span className={`stat-value ${totalBids === currentRound ? 'invalid' : ''}`}>
                  {totalBids}
                </span>
                <span className="stat-hint">≠ {currentRound}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Total Got:</span>
                <span className={`stat-value ${totalActual > 0 && totalActual !== currentRound ? 'invalid' : totalActual === currentRound ? 'valid' : ''}`}>
                  {totalActual}
                </span>
                <span className="stat-hint">= {currentRound}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">🃏 Cards:</span>
                <span className="stat-value">{currentRound}</span>
              </div>
            </div>
            {/* Inline Validation Message */}
            {validationMessage && (
              <div className={`inline-validation ${validationMessage.includes('Overbid') || validationMessage.includes('Underbid') ? 'info' : 'error'}`}>
                {validationMessage}
              </div>
            )}
          </div>

          <div className="entry-table-wrap">
            <table className="entry-table">
              <thead>
                <tr>
                  <th className="th-player">Player</th>
                  <th className="th-bid">🎯 Bid (0-{currentRound})</th>
                  <th className="th-actual">✅ Got (0-{currentRound})</th>
                  <th className="th-score">📊 Score</th>
                </tr>
              </thead>
              <tbody>
                {game.players.map((player, idx) => {
                  if (!currentRoundData) return null
                  
                  const bid = currentRoundData.bids[player]
                  const actual = currentRoundData.actual[player]
                  const score = currentRoundData.scores[player]
                  const forbiddenBid = getLastPlayerForbiddenBid(currentRound - 1, idx)
                  const showForbidden = forbiddenBid !== null
                  const requiredActual = getLastPlayerRequiredActual(currentRound - 1, idx)
                  const showRequired = requiredActual !== null
                  const isEliminated = eliminatedPlayers.includes(player)
                  const canPlay = !isEliminated

                  return (
                    <tr key={player} className={`entry-row ${isEliminated ? 'eliminated' : ''}`}>
                      <td className="td-player">
                        <strong>{player} {getPlayerIcon(player)}</strong>
                        {isEliminated && <span className="eliminated-tag">❌ ELIMINATED</span>}
                        {!isEliminated && showForbidden && (
                          <div className="player-hint">⚠️ Cannot bid {forbiddenBid} (total would equal {currentRound})</div>
                        )}
                        {!isEliminated && showRequired && (
                          <div className="player-hint must">✅ Must enter {requiredActual} (to total {currentRound})</div>
                        )}
                      </td>
                      <td className="td-bid">
                        <input
                          ref={el => inputRefs.current[`bid-${currentRound - 1}-${player}`] = el}
                          type="number"
                          min="0"
                          max={currentRound}
                          value={bid === null ? '' : bid}
                          onChange={(e) => handleBidChange(currentRound - 1, player, e.target.value)}
                          onKeyDown={(e) => handleKeyDown(e, currentRound - 1, idx, 'bid')}
                          className="input-bid"
                          placeholder="?"
                          autoFocus={idx === 0}
                          disabled={!canPlay}
                        />
                      </td>
                      <td className="td-actual">
                        <input
                          ref={el => inputRefs.current[`actual-${currentRound - 1}-${player}`] = el}
                          type="number"
                          min="0"
                          max={currentRound}
                          value={actual === null ? '' : actual}
                          onChange={(e) => handleActualChange(currentRound - 1, player, e.target.value)}
                          onKeyDown={(e) => handleKeyDown(e, currentRound - 1, idx, 'actual')}
                          className="input-actual"
                          placeholder="?"
                          disabled={!canPlay}
                        />
                      </td>
                      <td className="td-score">
                        {score !== null ? (
                          <span className={`score-pill ${score >= 0 ? 'positive' : 'negative'}`}>
                            {score > 0 ? '+' : ''}{score}
                          </span>
                        ) : (
                          <span className="score-empty">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="entry-footer">
            <div className="rules-reminder">
              <strong>Quick Rules:</strong> Bid 0 & get 0 = Round# points | Bid exact = Bid × 2 | Miss = -difference | <strong>Total Got must = Round# (not more, not less)</strong>
            </div>
          </div>
        </div>

        {/* History Panel */}
        <div className="history-panel">
          <div className="panel-header">
            <h3>📈 Complete History</h3>
          </div>
          
          <div className="history-wrap">
            <table className="history-table">
              <thead>
                <tr>
                  <th>R#</th>
                  {game.players.map(player => {
                    const isEliminated = eliminatedPlayers.includes(player)
                    return (
                      <th key={player} className={isEliminated ? 'eliminated-player' : ''}>
                        <span className={isEliminated ? 'strikeout' : ''}>{player} {getPlayerIcon(player)}</span>
                        <div className={`player-total ${isEliminated ? 'strikeout' : ''}`}>
                          {calculateCumulativeScore(player)}
                        </div>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {rounds.map((round, idx) => (
                  <tr key={round.id} className={currentRound === idx + 1 ? 'current' : ''}>
                    <td className="td-round-num">
                      <strong>{idx + 1}</strong>
                    </td>
                    {game.players.map(player => {
                      const bid = round.bids[player]
                      const actual = round.actual[player]
                      const score = round.scores[player]
                      const isEliminated = eliminatedPlayers.includes(player)
                      
                      return (
                        <td key={player} className={`td-history ${isEliminated ? 'eliminated-cell' : ''}`}>
                          {bid !== null ? (
                            <div className="history-content">
                              <div className="ba-line">
                                <span className={`h-bid ${isEliminated ? 'strikeout' : ''}`}>{bid}</span>
                                <span className="h-sep">/</span>
                                <span className={`h-actual ${isEliminated ? 'strikeout' : ''}`}>{actual !== null ? actual : '?'}</span>
                              </div>
                              {score !== null && (
                                <div className={`h-score ${score >= 0 ? 'pos' : 'neg'} ${isEliminated ? 'strikeout' : ''}`}>
                                  {score > 0 ? '+' : ''}{score}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="empty">—</span>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Game Rules */}
      <div className="rules-compact">
        <details>
          <summary>📖 Complete Game Rules</summary>
          <div className="rules-content">
            <div className="rule-item">🎯 <strong>Bid 0, Get 0:</strong> Score = Round number</div>
            <div className="rule-item">🎯 <strong>Bid &gt; 0, Get Exact:</strong> Score = Bid × 2 (Example: Bid 5, get 5 → Score = 10)</div>
            <div className="rule-item">❌ <strong>Miss Bid:</strong> Score = -(difference)</div>
            <div className="rule-item">⚠️ <strong>Bid Total:</strong> Cannot equal round number</div>
            <div className="rule-item">✅ <strong>Got Total:</strong> MUST equal round number</div>
          </div>
        </details>
      </div>

      {/* Keyboard Hint */}
      <div className="keyboard-hint">
        💡 <strong>Tip:</strong> Use <kbd>Tab</kbd> or <kbd>Enter</kbd> to move between fields quickly
      </div>
    </div>
  )
}

export default GameBoard
