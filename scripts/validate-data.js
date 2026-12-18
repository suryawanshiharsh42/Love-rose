// Run with: node scripts/validate-data.js
import { readFileSync } from 'node:fs'

const data = JSON.parse(readFileSync('src/data/languages.json', 'utf8'))
const problems = []
const seenLang = new Set()
const seenText = new Map()

data.forEach((row, i) => {
  for (const key of ['language', 'script', 'text']) {
    if (!row[key] || typeof row[key] !== 'string') problems.push(`#${i}: missing "${key}"`)
  }
  if (row.text !== row.text?.normalize('NFC')) problems.push(`${row.language}: text is not NFC-normalised`)
  if (seenLang.has(row.language)) problems.push(`${row.language}: duplicate language`)
  if (seenText.has(row.text)) problems.push(`${row.language}: same text as ${seenText.get(row.text)}`)
  seenLang.add(row.language)
  seenText.set(row.text, row.language)
})

const scripts = new Set(data.map((r) => r.script))
console.log(`${data.length} languages, ${seenText.size} unique expressions, ${scripts.size} writing systems`)
console.log(problems.length ? 'PROBLEMS:\n' + problems.join('\n') : 'No problems found.')
process.exit(problems.length ? 1 : 0)