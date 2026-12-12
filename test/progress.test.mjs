import test from 'node:test'
import assert from 'node:assert/strict'
import { dayNumber, streak, study, normalize } from '../site/progress.mjs'

test('one streak day per day of play, even across a new year', () => {
  const progress = { days: 0, words: [] }
  const today = dayNumber(new Date(2026, 11, 31, 23))
  const tomorrow = dayNumber(new Date(2027, 0, 1, 1))
  study(progress, 'praia', today)
  study(progress, 'praia', today)
  assert.equal(streak(progress, tomorrow), 1)
  study(progress, 'maçã', tomorrow)
  assert.equal(streak(progress, tomorrow), 2)
  assert.equal(streak(progress, tomorrow + 2), 0)
  study(progress, 'praia', tomorrow + 2)
  assert.equal(streak(progress, tomorrow + 2), 1)
  assert.deepEqual(progress.words, ['praia', 'maçã'])
})

test('forgiving input, even with a cedilla or combining tilde', () => {
  for (const [word, keys] of [['cão','cao'], ['AÇÚCAR','acucar'], ['lição','licao']])
    assert.equal(normalize(word), normalize(keys))
})
