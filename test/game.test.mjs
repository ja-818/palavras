import test from 'node:test'
import assert from 'node:assert/strict'
import { boards, start, select, pass, mix, place, count, solved, complete, columns } from '../site/game.mjs'
import { normalize } from '../site/progress.mjs'
import { wordCount } from '../site/words.mjs'

function player() { return {days:0, words:[]} }

test('all boards have distinct grids, picture clues and text clues',()=>{
  assert.equal(boards.length,30)
  assert.equal(new Set(boards.map(b=>b.words.map(w=>w.word).join())).size,30)
  assert.equal(new Set(boards.flatMap(b=>b.words.map(w=>w.word))).size,wordCount)
  for (const { words } of boards) {
    assert.ok(words.some(w=>/\p{Extended_Pictographic}/u.test(w.clue)))
    assert.ok(words.some(w=>/[a-z]/.test(w.clue)))
    assert.ok(words.some(w=>w.start>=columns && w.start%columns!==0))
  }
})

for (const board of boards) {
  const {cells,words,level} = board
  test('Nível '+(level+1)+' has connected, legal crossings and complete lessons',()=>{
    const reached = new Set([0])
    for (const id of reached) for (const i of words[id].path)
      for (const neighbor of cells[i].ids) reached.add(neighbor)
    assert.equal(reached.size,words.length)
    assert.equal(new Set(words.map(w=>w.word)).size,words.length)
    assert.ok(cells.filter(c=>!c.letter && c.clue===undefined).length<=2)
    for (const {word,clue,meaning,example,id,path,start,step} of words) {
      assert.ok(clue && meaning && example,word)
      assert.ok(example.toLowerCase().split(/[^\p{L}]/u).includes(word),word)
      assert.equal(cells[start].clue,id)
      assert.ok(word.length>=2 && word.length<=6)
      if (step===1) assert.ok(start%columns+word.length<columns)
      assert.equal(path.map(i=>cells[i].letter).join(''),normalize(word))
      assert.ok(path.some(i=>cells[i].ids.length===2))
    }
  })

  test('Nível '+(level+1)+' can be solved in either order with exactly one card per answer',()=>{
    for(const reverse of [true,false]){
      const state=start(board)
      const p=player()
      const shown=[]
      assert.equal(count(board,state),0)
      const blank=cells.filter((c,i)=>c.letter&&!state.filled[i]).length
      for (const word of reverse?[...words].reverse():words) {
        if (solved(state,word)) continue
        select(board,state,word.id)
        mix(state)
        while (!solved(state,word)) {
          const key=cells[state.focus].letter
          const slot=state.rack.indexOf(key)
          assert.notEqual(slot,-1)
          assert.ok(place(board,state,p,slot))
          shown.push(...state.pending.splice(0))
        }
      }
      assert.ok(complete(board,state))
      assert.equal(state.score,10*blank)
      assert.equal(p.words.length,words.length)
      assert.deepEqual(shown.sort(),words.map(w=>w.id).sort())
    }
  })
}

test('mistakes and passing keep progress, a hint fills one square for zero points',()=>{
  const b=boards[0], state=start(b), p=player()
  const initial=structuredClone(state)
  assert.equal(place(b,state,p,state.rack.findIndex(k=>k!==b.cells[state.focus].letter)),false)
  assert.deepEqual(state,initial)
  assert.ok(place(b,state,p,null,true))
  assert.equal(state.score,0)
  pass(b,state)
  assert.notEqual(state.id,initial.id)
  assert.equal(state.filled[initial.focus],'hint')
})
