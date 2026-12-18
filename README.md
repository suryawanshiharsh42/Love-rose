# Love Rose — a thousand ways to say "I love you"

A 3D rose built entirely from the words "I love you" in 118 languages and 25 writing systems. The words fly in, assemble into petals, stem and leaves, and a slow camera journey ends inside the bloom.

![Preview](docs/preview.png)

**Live demo:** https://suryawanshiharsh42.github.io/Love-rose/

## Built with
React, Three.js (via React Three Fiber), custom GLSL shaders, Vite.

## Run it locally
```bash
npm install
npm run dev
```
Open the address Vite prints (usually http://localhost:5173).

- `npm run build` — production build into `dist/`
- `npm run validate` — checks the language data for mistakes
- Add `?t=30` to the address to start the animation at 30 seconds.

## Adding a language
Add an entry to `src/data/languages.json` (`language`, `text`, `script`), then run `npm run validate`.

Click **Play music** to play the soundtrack.

**Use your own song:** save an mp3 as `public/music.mp3` (create the `public` folder if it doesn't exist). It loops with a fade in and out. Only use music you have the right to share publicly, because the file ends up in the repo and on the live site. Keep it a few MB so the page loads fast.

With no `music.mp3`, a soft ambient soundtrack generated live in the browser plays instead (`src/audio/ambient.js`).

The page respects `prefers-reduced-motion` and has Pause / Replay buttons.

## License
MIT
