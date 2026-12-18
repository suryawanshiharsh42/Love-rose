// Checks the language data for mistakes.  Run with:  npm run validate
import { readFileSync } from 'node:fs'

const file = new URL('../src/data/languages.json', import.meta.url)
const data = JSON.parse(readFileSync(file, 'utf8'))

const problems = []
const languages = new Set()
const texts = new Set()
const scripts = new Set()

data.forEach((entry, i) => {
  const where = `#${i + 1} ${entry.language || '(no language name)'}`

  for (const field of ['language', 'text', 'script']) {
    if (typeof entry[field] !== 'string' || entry[field].trim() === '') {
      problems.push(`${where}: "${field}" is missing or empty`)
    }
  }
  if (typeof entry.text !== 'string') return

  if (entry.text !== entry.text.trim()) problems.push(`${where}: extra space around the text`)
  if (entry.text !== entry.text.normalize('NFC')) problems.push(`${where}: text is not NFC-normalized`)
  if (entry.text.includes('\uFFFD')) problems.push(`${where}: contains a broken character`)
  if (languages.has(entry.language)) problems.push(`${where}: language listed twice`)
  if (texts.has(entry.text)) problems.push(`${where}: same text as another entry`)

  languages.add(entry.language)
  texts.add(entry.text)
  scripts.add(entry.script)
})

console.log(`${data.length} entries, ${languages.size} languages, ${texts.size} unique phrases, ${scripts.size} writing systems`)

if (problems.length > 0) {
  console.log('\nProblems found:')
  problems.forEach((p) => console.log(' - ' + p))
  process.exit(1)
}
console.log('Dataset looks valid.')