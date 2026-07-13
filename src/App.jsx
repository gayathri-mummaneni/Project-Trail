import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import keywords from './keywords.json'
import './App.css'

const GROUND_HEIGHT = 72
const WORD_HEIGHT = 46
const LANES = 10
const TOPIC_LABELS = {
  java: 'Java',
  react: 'React',
  angular: 'Angular',
  python: 'Python',
}

function createWord(level, wordList) {
  const lane = Math.floor(Math.random() * LANES)
  const drift = Math.random() * 18 - 9

  return {
    id: crypto.randomUUID(),
    text: wordList[Math.floor(Math.random() * wordList.length)],
    x: ((lane + 0.5) / LANES) * 100,
    y: -WORD_HEIGHT,
    speed: 0.045 + level * 0.005 + Math.random() * 0.018,
    drift,
  }
}

function App() {
  const [selectedTopic, setSelectedTopic] = useState('java')
  const wordList = keywords[selectedTopic]
  const topicLabel = TOPIC_LABELS[selectedTopic]
  const [fallingWords, setFallingWords] = useState([])
  const [score, setScore] = useState(0)
  const [missedWord, setMissedWord] = useState(null)
  const [status, setStatus] = useState('ready')
  const [typedWord, setTypedWord] = useState('')
  const [lastMatchedWord, setLastMatchedWord] = useState('')
  const arenaRef = useRef(null)
  const inputRef = useRef(null)
  const arenaHeightRef = useRef(620)
  const animationRef = useRef(null)
  const spawnRef = useRef(null)

  const isPlaying = status === 'playing'
  const level = useMemo(() => Math.floor(score / 8) + 1, [score])
  const bestScore = Number(
    localStorage.getItem(`fallingWordsBest:${selectedTopic}`) ?? 0,
  )

  const resetGame = useCallback(() => {
    setFallingWords([])
    setScore(0)
    setMissedWord(null)
    setTypedWord('')
    setLastMatchedWord('')
    setStatus('playing')
  }, [])

  const clearRound = useCallback(() => {
    setFallingWords([])
    setScore(0)
    setMissedWord(null)
    setTypedWord('')
    setLastMatchedWord('')
    setStatus('ready')
  }, [])

  const endGame = useCallback((word) => {
    setStatus('ended')
    setMissedWord(word.text)
    setFallingWords((current) =>
      current.map((item) =>
        item.id === word.id ? { ...item, crashed: true } : item,
      ),
    )
  }, [])

  useEffect(() => {
    if (isPlaying) {
      inputRef.current?.focus()
    }
  }, [isPlaying])

  useEffect(() => {
    const updateArenaHeight = () => {
      arenaHeightRef.current = arenaRef.current?.clientHeight ?? 620
    }

    updateArenaHeight()

    if (!arenaRef.current || !('ResizeObserver' in window)) {
      window.addEventListener('resize', updateArenaHeight)
      return () => window.removeEventListener('resize', updateArenaHeight)
    }

    const observer = new ResizeObserver(updateArenaHeight)
    observer.observe(arenaRef.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!isPlaying) {
      clearInterval(spawnRef.current)
      cancelAnimationFrame(animationRef.current)
      return
    }

    spawnRef.current = setInterval(() => {
      setFallingWords((current) => [...current, createWord(level, wordList)])
    }, Math.max(760, 1500 - level * 90))

    let previousTime = performance.now()

    const tick = (currentTime) => {
      const delta = Math.min(currentTime - previousTime, 32)
      previousTime = currentTime

      setFallingWords((current) => {
        let crashedWord = null
        const nextWords = current.map((word) => {
          const nextY = word.y + word.speed * delta
          const landingLine = arenaHeightRef.current - GROUND_HEIGHT - WORD_HEIGHT

          if (!crashedWord && nextY >= landingLine) {
            crashedWord = word
          }

          return { ...word, y: nextY }
        })

        if (crashedWord) {
          endGame(crashedWord)
          return nextWords
        }

        return nextWords
      })

      animationRef.current = requestAnimationFrame(tick)
    }

    animationRef.current = requestAnimationFrame(tick)

    return () => {
      clearInterval(spawnRef.current)
      cancelAnimationFrame(animationRef.current)
    }
  }, [endGame, isPlaying, level, wordList])

  useEffect(() => {
    if (status === 'ended' && score > bestScore) {
      localStorage.setItem(`fallingWordsBest:${selectedTopic}`, String(score))
    }
  }, [bestScore, score, selectedTopic, status])

  const handleTopicChange = (event) => {
    setSelectedTopic(event.target.value)
    clearRound()
  }

  const handleWordChange = (event) => {
    const value = event.target.value.toLowerCase().trim()

    setTypedWord(value)

    if (!isPlaying || !value) {
      return
    }

    setFallingWords((current) => {
      const matchingWord = current
        .filter((word) => word.text === value)
        .sort((a, b) => b.y - a.y)[0]

      if (!matchingWord) {
        return current
      }

      setScore((currentScore) => currentScore + 1)
      setLastMatchedWord(matchingWord.text)
      setTypedWord('')
      return current.filter((word) => word.id !== matchingWord.id)
    })
  }

  const handleInputKeyDown = (event) => {
    if (event.key === 'Enter' && status !== 'playing') {
      resetGame()
    }
  }

  return (
    <main className="game-shell">
      <section className="topbar" aria-label="Game status">
        <div>
          <p className="eyebrow">{topicLabel} typing survival</p>
          <h1>Falling Keywords</h1>
        </div>
        <div className="stats">
          <div className="stat">
            <span>Score</span>
            <strong>{score}</strong>
          </div>
          <div className="stat">
            <span>Level</span>
            <strong>{level}</strong>
          </div>
          <div className="stat">
            <span>Best</span>
            <strong>{Math.max(bestScore, score)}</strong>
          </div>
        </div>
      </section>

      <section className="arena-panel">
        <div
          className="arena"
          ref={arenaRef}
          role="application"
          aria-label={`Falling ${topicLabel} keywords game`}
        >
          <div className="sky-grid" />
          {fallingWords.map((word) => (
            <span
              className={`falling-word${word.crashed ? ' crashed' : ''}`}
              key={word.id}
              style={{
                left: `${word.x}%`,
                top: `${word.y}px`,
                transform: `translateX(calc(-50% + ${word.drift}px))`,
              }}
            >
              {word.text}
            </span>
          ))}

          <div className="ground">
            <span>Ground line</span>
          </div>

          {status !== 'playing' && (
            <div className="overlay">
              <div className="dialog">
                <p className="eyebrow">
                  {status === 'ready' ? 'Ready when you are' : 'Game over'}
                </p>
                <h2>
                  {status === 'ready'
                    ? `Type each ${topicLabel} keyword before it lands.`
                    : `${missedWord} touched the ground.`}
                </h2>
                <p>
                  {status === 'ready'
                    ? 'Press start, then type the complete falling word.'
                    : `You scored ${score}. Press Enter or restart to play again.`}
                </p>
                <button type="button" onClick={resetGame}>
                  {status === 'ready' ? 'Start game' : 'Restart'}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="control-strip" aria-label="Game controls">
        <label className="type-box">
          <span className="label">Type word</span>
          <input
            ref={inputRef}
            type="text"
            value={typedWord}
            onChange={handleWordChange}
            onKeyDown={handleInputKeyDown}
            disabled={!isPlaying}
            placeholder={
              isPlaying ? `type ${topicLabel.toLowerCase()} keyword` : 'start the game'
            }
            autoComplete="off"
            spellCheck="false"
          />
        </label>
        <div>
          <span className="label">Last match</span>
          <strong>{lastMatchedWord || '-'}</strong>
        </div>
        <label className="topic-select">
          <span className="label">Topic</span>
          <select value={selectedTopic} onChange={handleTopicChange}>
            {Object.keys(keywords).map((topic) => (
              <option key={topic} value={topic}>
                {TOPIC_LABELS[topic]}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={resetGame}>
          New game
        </button>
      </section>
    </main>
  )
}

export default App
