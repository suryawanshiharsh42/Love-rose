// Plays your own song (public/music.mp3) on a loop, with a gentle fade in and out.
// If the file is missing or the browser can't play it, it quietly falls back
// to the built-in ambient music, so the button always does something.
import { createAmbient } from './ambient.js'

const FILE = import.meta.env.BASE_URL + 'music.mp3' // BASE_URL keeps it working on GitHub Pages
const VOLUME = 0.7 // 0 is silent, 1 is full

export function createMusic() {
  const audio = new Audio(FILE)
  audio.loop = true
  audio.volume = 0

  let ambient = null
  let usingAmbient = false
  let playing = false
  let fade = null

  // Slides the volume to `target` over `seconds`, then calls `done`
  function fadeTo(target, seconds, done) {
    clearInterval(fade)
    const from = audio.volume
    const began = performance.now()
    fade = setInterval(() => {
      const k = Math.min((performance.now() - began) / (seconds * 1000), 1)
      audio.volume = from + (target - from) * k
      if (k === 1) {
        clearInterval(fade)
        done?.()
      }
    }, 50)
  }

  function fallBack() {
    usingAmbient = true
    ambient ??= createAmbient()
    if (playing) ambient.start()
  }

  // Pause in background tabs, like most sites do
  function onVisibility() {
    if (!playing || usingAmbient) return
    if (document.hidden) audio.pause()
    else audio.play().catch(() => {})
  }
  document.addEventListener('visibilitychange', onVisibility)

  return {
    // Call from a click: browsers block sound until the person acts
    start() {
      playing = true
      if (usingAmbient) return ambient.start()
      audio.play().then(() => fadeTo(VOLUME, 3)).catch(fallBack)
    },
    stop() {
      playing = false
      if (usingAmbient) return ambient.stop()
      fadeTo(0, 1.2, () => audio.pause())
    },
    dispose() {
      document.removeEventListener('visibilitychange', onVisibility)
      clearInterval(fade)
      audio.pause()
      audio.src = ''
      ambient?.dispose()
    },
  }
}
