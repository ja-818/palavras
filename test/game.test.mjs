import test from 'node:test'
import assert from 'node:assert/strict'
import { decks } from '../site/words.mjs'
import { normalize } from '../site/progress.mjs'
import { grade, start, submit, reveal } from '../site/game.mjs'

const progress = () => ({ level: 0, days: 0, words: [], rounds: {} })

test('three distinct decks, complete entries, cloze clues hide exactly the answer', () => {
  assert.deepEqual(decks.map(d => d.length), [50, 50, 50])
  const keys = new Set()
  for (const {word, example, meaning} of decks.flat()) {
    const key = normalize(word)
    assert.match(key, /^[A-Z]{5}$/)
    assert.ok(!keys.has(key))
    keys.add(key)
    assert.ok(meaning)
    assert.equal(example.toLowerCase().split(word).length, 2)
    assert.ok(example.toLowerCase().split(/[^\p{L}]/u).includes(word))
  }
})

test('exact letters are counted first and duplicates have limits', () => {
  assert.deepEqual(grade('carro', 'praia'), ['absent','moved','moved','absent','absent'])
  assert.deepEqual(grade('aaaaa', 'praia'), ['absent','absent','correct','absent','correct'])
  assert.deepEqual(grade('pocao','poção'), Array(5).fill('correct'))
})

test('invalid attempts cost nothing, hints skip known letters and persist', () => {
  const p = progress()
  const r = start(p)
  assert.ok(submit(p))
  r.input = [...'PORTA']
  submit(p)
  r.input = [...'PORTA']
  assert.ok(submit(p))
  assert.equal(r.guesses.length, 1)
  reveal(r)
  assert.deepEqual(r.fixed,[1])
  assert.equal(r.input[1],'R')
  submit(p)
  assert.equal(r.input.join(''),'R')
})

test('every answer can be completed without accents and studied once per deck', () => {
  const p = progress()
  for (const level of decks.keys()) {
    p.level = level
    for (const _ of decks[level]) {
      const r = start(p)
      assert.ok(!p.words.includes(r.word))
      r.input = [...normalize(r.word)]
      submit(p)
      assert.ok(r.done)
    }
    const previous = p.rounds[level].word
    assert.notEqual(start(p).word, previous)
  }
  assert.equal(p.words.length,150)
})

test('the sixth missed guess also saves the word for review', () => {
  const p = progress()
  const r = start(p)
  for (const guess of ['CARRO','FESTA','CLARO','BANCO','PESCA','NAVIO']) {
    assert.equal(r.done,false)
    r.input = [...guess]
    submit(p)
  }
  assert.equal(r.done,true)
  assert.deepEqual(p.words,['praia'])
})
