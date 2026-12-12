import { normalize, study } from './progress.mjs'
import { entries } from './words.mjs'
import { grids } from './grids.mjs'

export const columns = 7
export const difficulties = ['Fácil', 'Médio', 'Difícil']

function compile(spec, level) {
  const cells = []
  const words = spec.split(' ').map((token,id) => {
    const [,index,arrow,word] = token.match(/^(\d+)([>v])(.+)$/)
    const start = Number(index)
    const step = arrow === '>' ? 1 : columns
    cells[start] = { clue: id }
    const path = [...normalize(word)].map((letter,i) => {
      const pos = start + step * (i+1)
      cells[pos] ??= { letter, ids: [] }
      cells[pos].ids.push(id)
      return pos
    })
    return { ...entries.get(word), id, start, step, path }
  })
  const size = Math.ceil(cells.length / columns) * columns
  return { level, difficulty: Math.floor(level/10), words, cells: Array.from({length:size}, (_,i) => cells[i] || {}) }
}
export const boards = grids.map(compile)
export const solved = (state, word) => word.path.every(i => state.filled[i])
export const count = (board,state) => board.words.filter(w => solved(state,w)).length
export const complete = (board,state) => count(board,state) === board.words.length

function shuffle(items) {
  for (let i=items.length-1; i>0; i--) {
    const j = Math.floor(Math.random()*(i+1))
    const temp = items[i]
    items[i] = items[j]
    items[j] = temp
  }
  return items
}
export function mix(state) {
  const before = state.rack.join(',')
  shuffle(state.rack)
  if (state.rack.join(',') === before) state.rack.push(state.rack.shift())
}

export function select(board, state, id, focus) {
  const word = board.words[id]
  const empty = word.path.filter(i => !state.filled[i])
  if (!empty.length) return
  state.focus = empty.includes(focus) ? focus : empty[0]
  if (state.id === id && state.rack) return
  state.id = id
  const rack = empty.map(i => board.cells[i].letter)
  const spare = shuffle([...'AEIOUBCDFGLMNPRSTV'].filter(key => !rack.includes(key)))
  while (rack.length < 6) rack.push(spare.pop())
  state.rack = rack
  mix(state)
}

export function pass(board,state) {
  for (let step=1; step<=board.words.length; step++) {
    const id = (state.id + step) % board.words.length
    if (!solved(state,board.words[id])) {
      select(board,state,id)
      return
    }
  }
}

export function start(board) {
  const state = { filled:{}, pending:[], score:0 }
  const first = board.words.find(w => w.step === 1 && w.path.length >= 3)
  const giftCount = [6,3,0][board.difficulty]
  // Spread starter letters across the board. Leave the first answer for the player.
  const candidates = board.cells.map((_,i) => i).filter(i => board.cells[i].letter && !first.path.includes(i))
  for (let n=0; n<giftCount; n++) {
    const i = candidates[Math.floor((n+[.1,.55,.45,.1,.38,.8][n])*candidates.length/giftCount)]
    if (board.cells[i].ids.every(id => board.words[id].path.filter(j => !state.filled[j]).length >= 2))
      state.filled[i] = 'given'
  }
  select(board,state,first.id)
  return state
}

export function place(board,state,progress,slot,hint=false) {
  if (state.pending.length || complete(board,state)) return false
  const { focus, id } = state
  const cell = board.cells[focus]
  if (hint) slot = state.rack.indexOf(cell.letter)
  if (state.rack[slot] !== cell.letter) return false
  state.rack[slot] = null
  state.filled[focus] = hint ? 'hint' : 'played'
  if (!hint) state.score += 10
  // One shared square can complete two answers. Queue both cards in play order.
  for (const other of [id,...cell.ids.filter(x => x !== id)]) {
    const word = board.words[other]
    if (!solved(state,word)) continue
    study(progress,word.word)
    state.pending.push(other)
  }
  if (solved(state,board.words[id])) pass(board,state)
  else select(board,state,id)
  return true
}
