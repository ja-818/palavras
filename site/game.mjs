import { normalize, study } from './progress.mjs'
import { decks } from './words.mjs'

export const levels = ['Fácil', 'Médio', 'Difícil']
export const entries = new Map(decks.flat().map(entry => [entry.word, entry]))

export function grade(guess, answer) {
  const left = [...normalize(answer)]
  const keys = [...normalize(guess)]
  // Reserve exact matches before spending the other copies of each letter.
  const marks = keys.map((key, i) => {
    if (key !== left[i]) return 'absent'
    left[i] = null
    return 'correct'
  })
  keys.forEach((key, i) => {
    if (marks[i] === 'correct') return
    const j = left.indexOf(key)
    if (j < 0) return
    left[j] = null
    marks[i] = 'moved'
  })
  return marks
}

export function start(progress) {
  const { level, words, rounds } = progress
  const deck = decks[level]
  const last = rounds[level]?.word
  const fresh = deck.filter(item => !words.includes(item.word))
  const pool = fresh.length ? fresh : deck.filter(item => item.word !== last)
  const pick = fresh.length === deck.length ? 0 : Math.floor(Math.random() * pool.length)
  rounds[level] = {
    word: pool[pick].word, guesses: [], input: ['', '', '', '', ''],
    fixed: [], cursor: 0, hint: false, done: false
  }
  return rounds[level]
}

export function reveal(round) {
  const answer = normalize(round.word)
  const i = round.input.findIndex((_, i) => !round.fixed.includes(i)
    && !round.guesses.some(g => g[i] === answer[i]))
  if (i === -1) return false
  round.fixed.push(i)
  round.input[i] = answer[i]
  round.cursor = round.input.indexOf('')
  return true
}

export function submit(progress) {
  const round = progress.rounds[progress.level]
  const guess = round.input.join('')
  if (guess.length !== 5) return 'Complete as cinco letras'
  if (round.guesses.includes(guess)) return 'Você já tentou essa combinação'
  round.guesses.push(guess)
  round.done = guess === normalize(round.word) || round.guesses.length === 6
  if (round.done) study(progress, round.word)
  else {
    round.input = round.input.map((key, i) => round.fixed.includes(i) ? key : '')
    round.cursor = round.input.indexOf('')
  }
}
