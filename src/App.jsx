import { useCallback, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import phrases from './data/languages.json'
import Scene from './components/Scene.jsx'
import { createAmbient } from './audio/ambient.js'

// Numbers come straight from the dataset, so they can't be wrong
const languageCount = phrases.length
const scriptCount = new Set(phrases.map((p) => p.script)).size

export default function App() {
  // State is a value React remembers. When it changes, the screen updates.
  // Start paused if the device asks for reduced motion.
  const [playing, setPlaying] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  const [runId, setRunId] = useState(0) // changing this restarts the animation
  const [finished, setFinished] = useState(false) // true once the closing quote should show
  const onFinish = useCallback((done) => setFinished(done), [])

  // Music starts only when the person asks (browsers block sound until a click)
  const [music, setMusic] = useState(false)
  const ambient = useRef(null)
  useEffect(() => () => ambient.current?.dispose(), [])
  const toggleMusic = () => {
    ambient.current ??= createAmbient()
    if (music) ambient.current.stop()
    else ambient.current.start()
    setMusic(!music)
  }

  return (
    <div className="page">
      <Canvas camera={{ position: [0, 1.2, 11], fov: 45 }} dpr={[1, 2]} gl={{ alpha: true }}>
        <Scene playing={playing} runId={runId} onFinish={onFinish} />
      </Canvas>

      {/* a dark edge and a little film grain, like a real lens */}
      <div className="vignette" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      <header className="header">
        <p className="brand">THE LANGUAGE OF LOVE</p>
        <nav>
          <details>
            <summary>About</summary>
            <p>A rose made from the words “I love you” in many languages.</p>
          </details>
          <button onClick={toggleMusic} aria-pressed={music}>
            {music ? 'Mute music' : 'Play music'}
          </button>
          <button onClick={() => { setRunId(runId + 1); setPlaying(true) }}>Replay</button>
          <button onClick={() => setPlaying(!playing)}>
            {playing ? 'Pause motion' : 'Play motion'}
          </button>
        </nav>
      </header>

      <section className="hero">
        <h1 key={finished ? 'quote' : 'title'} className="fade">
          {finished
            ? 'Love is the one thing that sounds beautiful in every language.'
            : 'A thousand ways to say I love you.'}
        </h1>
        <p>Different words. Different worlds. One feeling that needs no translation.</p>
        <p className="stats">
          {languageCount} languages · {scriptCount} writing systems
        </p>
        <footer>Made of words, held together by feeling.</footer>
      </section>
    </div>
  )
}