// A soft, endless ambient soundtrack, made live in the browser.
// No audio file is needed, so there is nothing to license or download.
//
// Two layers: slow warm chords (a "pad") and a few gentle bell notes,
// both sent through a long, soft echo (reverb) so they melt together.

const CHORD_SECONDS = 12
// Each chord is a list of MIDI note numbers (60 = middle C).
const CHORDS = [
  [48, 55, 59, 62, 64], // C major 9
  [45, 52, 55, 59, 60], // A minor 9
  [41, 48, 52, 57, 59], // F major 7 (sharp 11)
  [43, 50, 52, 57, 59], // G 6/9
]
// Bell notes: a pentatonic scale, so every note sounds good over every chord.
const BELLS = [72, 74, 76, 79, 81, 84]

const mtof = (m) => 440 * 2 ** ((m - 69) / 12)
const pick = (list) => list[Math.floor(Math.random() * list.length)]

export function createAmbient() {
  let ctx = null
  let master = null
  let dry = null
  let reverb = null
  let timer = null
  let stopTimer = null
  let playing = false
  let nextChord = 0
  let nextBell = 0
  let chordIndex = 0

  // Builds the sound engine the first time it is needed
  function setup() {
    ctx = new (window.AudioContext || window.webkitAudioContext)()
    master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)

    dry = ctx.createGain()
    dry.gain.value = 0.7
    dry.connect(master)

    // Reverb: a few seconds of fading noise makes a "big room"
    const length = Math.floor(ctx.sampleRate * 4)
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const data = impulse.getChannelData(c)
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3
    }
    const convolver = ctx.createConvolver()
    convolver.buffer = impulse
    reverb = ctx.createGain()
    reverb.gain.value = 0.9
    reverb.connect(convolver)
    convolver.connect(master)
  }

  // One soft chord note: two slightly detuned oscillators, slow fade in and out
  function padNote(midi, when, seconds) {
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 900
    const gain = ctx.createGain()
    const peak = 0.045
    gain.gain.setValueAtTime(0, when)
    gain.gain.linearRampToValueAtTime(peak, when + 3.5)
    gain.gain.setValueAtTime(peak, when + seconds - 1)
    gain.gain.linearRampToValueAtTime(0, when + seconds + 3)
    filter.connect(gain)
    gain.connect(dry)
    gain.connect(reverb)
    for (const cents of [-7, 7]) {
      const osc = ctx.createOscillator()
      osc.type = 'triangle'
      osc.frequency.value = mtof(midi)
      osc.detune.value = cents
      osc.connect(filter)
      osc.start(when)
      osc.stop(when + seconds + 3.2)
    }
  }

  // One bell: a quick "ting" that rings out for a few seconds
  function bell(midi, when) {
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, when)
    gain.gain.linearRampToValueAtTime(0.05, when + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 5)
    gain.connect(dry)
    gain.connect(reverb)
    ;[1, 2.01].forEach((multiple, i) => {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = mtof(midi) * multiple
      const level = ctx.createGain()
      level.gain.value = i === 0 ? 1 : 0.25
      osc.connect(level)
      level.connect(gain)
      osc.start(when)
      osc.stop(when + 5.2)
    })
  }

  // Runs every second and schedules the next few seconds of music
  function schedule() {
    const horizon = ctx.currentTime + 3
    while (nextChord < horizon) {
      CHORDS[chordIndex % CHORDS.length].forEach((note, i) =>
        padNote(note, nextChord + i * 0.4, CHORD_SECONDS),
      )
      chordIndex++
      nextChord += CHORD_SECONDS
    }
    while (nextBell < horizon) {
      bell(pick(BELLS), nextBell)
      nextBell += 2.5 + Math.random() * 4
    }
  }

  // Browsers pause sound in background tabs; do the same so it never piles up
  function onVisibility() {
    if (!ctx || !playing) return
    if (document.hidden) ctx.suspend()
    else ctx.resume()
  }
  document.addEventListener('visibilitychange', onVisibility)

  return {
    // Must be called from a click: browsers block sound until the person acts
    async start() {
      if (playing) return
      if (!ctx) setup()
      clearTimeout(stopTimer)
      await ctx.resume()
      playing = true
      const now = ctx.currentTime
      if (!timer) {
        nextChord = now + 0.2
        nextBell = now + 4
        chordIndex = 0
        timer = setInterval(schedule, 1000)
        schedule()
      }
      master.gain.cancelScheduledValues(now)
      master.gain.setValueAtTime(master.gain.value, now)
      master.gain.linearRampToValueAtTime(0.9, now + 4) // fade in
    },
    stop() {
      if (!playing) return
      playing = false
      const now = ctx.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.setValueAtTime(master.gain.value, now)
      master.gain.linearRampToValueAtTime(0, now + 1.5) // fade out
      stopTimer = setTimeout(() => {
        clearInterval(timer)
        timer = null
        ctx.suspend()
      }, 1700)
    },
    dispose() {
      document.removeEventListener('visibilitychange', onVisibility)
      clearInterval(timer)
      clearTimeout(stopTimer)
      if (ctx) ctx.close()
    },
  }
}
