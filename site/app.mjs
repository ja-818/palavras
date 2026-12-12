import { read, save, streak, normalize } from './progress.mjs'
import { entries } from './words.mjs'
import { boards, columns, difficulties, start, select, mix, pass, place, solved, complete, count } from './game.mjs'

const $ = selector => document.querySelector(selector)
const icon = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`
const dialog = $('dialog')
const progress = read()
let board, state, noticeTimer, warned = false
function flash(text) {
  const notice = $('#notice')
  if (dialog.open) dialog.append(notice)
  else document.body.append(notice)
  notice.textContent = text
  notice.classList.add('visible')
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => notice.classList.remove('visible'), 2400)
}
function persist() {
  if (!save(progress) && !warned) {
    warned = true
    flash('Sem espaço para salvar neste navegador.')
  }
}

function sheet(title, html, kind = '') {
  dialog.className = kind
  $('#content').innerHTML = `<h2 id="title">${title}</h2>${html}`
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
const locked = () => dialog.classList.contains('result')
dialog.oncancel = e => { if (locked()) e.preventDefault() }
dialog.onclick = event => {
  if (event.target === dialog && !locked()) {
    const box = dialog.getBoundingClientRect()
    if (event.clientY < box.top || event.clientX < box.left || event.clientX > box.right || event.clientY > box.bottom) dialog.close()
  }
}
dialog.onclose = () => {
  window.speechSynthesis?.cancel()
  $('#notice').classList.remove('visible')
  document.body.append($('#notice'))
}
$('#close').onclick = () => dialog.close()

function load(level,replay=false) {
  board = boards[level]
  progress.level = level
  if (replay || !progress.rounds[level]) progress.rounds[level] = start(board)
  state = progress.rounds[level]
  $('#game').style.setProperty('--rows',board.cells.length/columns)
  render()
}

const picture = text => /\p{Extended_Pictographic}/u.test(text)
function square(cell,i,active) {
  if (cell.clue !== undefined) {
    const word = board.words[cell.clue]
    const down = word.step === columns
    const done = solved(state,word)
    const style = [down ? 'vertical' : 'horizontal', word.id===active?.id?'current':'',
      done?'solved':'',picture(word.clue)?'picture':'text'].join(' ')
    const label = done ? 'Rever '+word.word : word.clue+', '+(down?'vertical':'horizontal')+', '+word.path.length+' letras'
    return `<button class="clue ${style}" data-word="${word.id}" aria-label="${label}">
      <span>${word.clue}</span><i></i>${done?icon('check'):''}</button>`
  }
  if (!cell.letter) return `<div class="stamp">${icon('flower')}</div>`
  const selected = active?.path.includes(i)
  const classes = ['cell',selected?'selected':'',selected && i===state.focus?'focus':'',state.filled[i] || '']
  for (const id of cell.ids) {
    const {path,step} = board.words[id]
    if (path.at(-1) === i && (step===columns || i%columns!==columns-1) && board.cells[i+step]?.letter)
      classes.push(step===1?'endX':'endY')
  }
  const letter = state.filled[i] ? cell.letter : ''
  return `<button class="${classes.join(' ')}" data-cell="${i}" aria-label="Linha ${Math.floor(i/columns)+1}, coluna ${i%columns+1}, ${letter || 'vazia'}">${letter}</button>`
}

function formatExample(entry, replacement) {
  // Match whole words, including short answers such as "ar" or "os".
  return entry.example.split(/([a-zà-ü]+)/i).map(part =>
    part.toLowerCase() === entry.word ? replacement(part) : part).join('')
}

function render() {
  const done = complete(board,state)
  const active = done ? null : board.words[state.id]
  $('#streak span').textContent = streak(progress)
  $('#level').innerHTML = `Nível ${board.level+1} <span>${difficulties[board.difficulty]}</span>${icon('down')}`
  $('#counter').innerHTML = `${count(board,state)} / ${board.words.length} <small>palavras</small>`
  $('#points strong').textContent = state.score
  $('#grid').innerHTML = board.cells.map((cell,i) => square(cell,i,active)).join('')
  $('#game').classList.toggle('done',done)
  if (!done) {
    let prompt = active.meaning
    if (board.difficulty===1) prompt = formatExample(active, () => '___')
    if (board.difficulty===2) prompt = active.clue
    const heading = ['Em espanhol', 'Complete a frase', 'Pista'][board.difficulty]
    $('#cue').innerHTML = `<div class="direction ${active.step===columns?'down':''}">${icon('arrow')}</div>
      <div><div class="eyebrow">${heading} · ${active.path.length} letras</div>
      <div class="prompt ${prompt.length>16?'long':''}" lang="${board.difficulty?'pt-BR':'es'}">${prompt[0].toUpperCase()+prompt.slice(1)}</div></div>`
    $('#rack').innerHTML = state.rack.map((key,i) => key ?
      `<button data-slot="${i}" data-key="${key}">${key}</button>` : '<span></span>').join('')
  } else {
    $('#cue').innerHTML = `<button id="end">${icon('star')} Nível completo · Ver resultado ${icon('arrow')}</button>`
    $('#end').onclick = summary
  }
  persist()
  if (state.pending.length) result()
}

function tapWord(id) {
  const word = board.words[id]
  if (solved(state,word)) review(word)
  else {
    select(board,state,id)
    render()
  }
}
$('#grid').onclick = e => {
  const btn = e.target.closest('button')
  if (!btn) return
  if (btn.dataset.word !== undefined) return tapWord(Number(btn.dataset.word))
  const pos = Number(btn.dataset.cell)
  const {ids} = board.cells[pos]
  const available = ids.filter(id => !solved(state,board.words[id]))
  if (!available.length) return review(board.words[ids[0]])
  const toggle = state.focus===pos || state.filled[pos]
  const id = toggle ? (available.find(id=>id!==state.id) ?? available[0])
    : available.includes(state.id) ? state.id : available[0]
  select(board,state,id,pos)
  render()
}

const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches
function play(slot,hint=false) {
  const pos = state.focus
  if (!place(board,state,progress,slot,hint)) {
    const tile = $('[data-slot="'+slot+'"]')
    if (motion) tile?.animate({transform:['translateX(0)','translateX(-6px)','translateX(6px)','translateX(0)']},240)
    flash('Quase! Tente outra letra.')
    return
  }
  $('#notice').classList.remove('visible')
  render()
  if (motion) $('[data-cell="'+pos+'"]').animate({transform:['scale(.75)','scale(1.1)','scale(1)']},220)
}
$('#rack').onclick = e => {
  const tile = e.target.closest('button')
  if (tile) play(Number(tile.dataset.slot))
}
$('#shuffle').onclick = () => {
  mix(state)
  render()
  if (motion) for (const btn of $('#rack').children)
    btn.animate({transform:['translateY(-7px) rotate(-7deg)','none']},220)
}
$('#pass').onclick = () => {
  if (count(board,state)===board.words.length-1) return flash('Última palavra! Use Dica para revelar uma letra.')
  pass(board,state)
  render()
}
$('#hint').onclick = () => play(null,true)
document.addEventListener('keydown', event => {
  if (dialog.open || complete(board,state) || event.metaKey || event.ctrlKey || event.altKey) return
  const key = normalize(event.key)
  if (!/^[A-Z]$/.test(key)) return
  const slot = state.rack.indexOf(key)
  if (slot!==-1) play(slot)
  else flash('Escolha uma das letras abaixo.')
})

$('#level').onclick = () => {
  const descriptions = ['Tradução em espanhol e letras iniciais','Frase para completar e algumas letras','Só as pistas do tabuleiro']
  sheet('Níveis',difficulties.map((name,d) => `<h3>${name}</h3><small>${descriptions[d]}</small>
    <div class="levels">${boards.filter(b=>b.difficulty===d).map(b=>{
      const s = progress.rounds[b.level]
      const status = s ? complete(b,s) ? 'finished' : 'started' : ''
      return `<button class="${status} ${b===board?'here':''}" data-level="${b.level}" aria-label="Nível ${b.level+1}">${b.level+1}${status==='finished'?icon('check'):''}</button>`
    }).join('')}</div>`).join('')+'<p>Cada nível guarda sua partida neste aparelho.</p>')
  for (const btn of dialog.querySelectorAll('[data-level]')) btn.onclick = () => {
    dialog.close()
    load(Number(btn.dataset.level))
    if (complete(board,state) && !state.pending.length) summary()
  }
}
$('#how').onclick = () => {
  sheet('Como jogar',`
    <p>Toque em uma pista ou numa casa. Siga a seta e toque nas letras para preencher a palavra. Toque de novo no cruzamento para mudar de direção.</p>
    <p>Use C para Ç e ignore os acentos. A grafia completa aparece quando você termina a palavra.</p>
    <p>${icon('star')} Cada acerto vale 10 pontos. <strong>Dica</strong> revela a letra em destaque sem marcar pontos. <strong>Passar</strong> muda de palavra e mantém seus acertos. <strong>Misturar</strong> troca a ordem das letras.</p>
    <p>Toque numa pista com ✓ para rever a palavra.</p>
    <details lang="es"><summary>Cómo jugar en español</summary>
    <p>Toca una pista y sigue la flecha. Elige una ficha para la casilla naranja. Toca dos veces un cruce para cambiar de dirección. Escribe sin tildes y usa C para Ç.</p>
    <p>Cada letra correcta suma 10 puntos. Dica revela una letra sin puntos, Passar cambia de palabra y Misturar mezcla las fichas. El libro guarda las palabras para repasar.</p></details>
    <details><summary>Jogar sem internet</summary>
    <p>Abra o jogo uma vez com internet. No Safari, use Compartilhar → Adicionar à Tela de Início. No Chrome, use o menu → Adicionar à tela inicial.</p>
    <p>A voz em português do Brasil depende do aparelho e pode precisar de internet.</p></details>`)
}
function speak(text) {
  const synth = window.speechSynthesis
  const fail = () => flash('Voz indisponível. Ative uma voz pt-BR no aparelho.')
  if (!synth || !window.SpeechSynthesisUtterance) return fail()
  synth.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'pt-BR'
  utterance.rate = .86
  const voices = synth.getVoices().filter(v => /^pt[-_]BR$/i.test(v.lang))
  const voice = voices.find(v => v.localService) || voices[0]
  if (voice) utterance.voice = voice
  utterance.onerror = e => {
    if (!['canceled','interrupted'].includes(e.error) && dialog.open) fail()
  }
  synth.speak(utterance)
}
window.speechSynthesis?.getVoices()

function card({ word, meaning, example }) {
  return `<article>
    <div class="word">${word}<button class="audio" aria-label="Ouvir palavra">${icon('sound')}</button></div>
    <div class="translation" lang="es">${meaning}</div>
    <div class="sentenceBox">
      <div class="eyebrow">Em uma frase</div>
      <div>${formatExample({word,example}, text => '<strong>'+text+'</strong>')}</div>
      <button class="listen">${icon('sound')} Ouvir frase</button>
    </div></article>`
}
function wireAudio(entry) {
  $('.audio').onclick = () => speak(entry.word)
  $('.listen').onclick = () => speak(entry.example)
}
function review(entry) {
  sheet('Revisão',card(entry))
  wireAudio(entry)
}
function result() {
  const entry = board.words[state.pending[0]]
  const more = state.pending.length>1
  const last = complete(board,state)
  sheet('Muito bem!',`
    ${card(entry)}
    <div class="saved">${icon('book')} No seu caderno · ${progress.words.length} ${progress.words.length===1?'palavra':'palavras'}</div>
    <button class="primary" id="next">${more?'Ver palavra cruzada':last?'Ver resultado':'Continuar'} ${icon('arrow')}</button>`,'result')
  wireAudio(entry)
  $('#next').onclick = () => {
    window.speechSynthesis?.cancel()
    state.pending.shift()
    persist()
    if (more) result()
    else if (last) summary()
    else dialog.close()
  }
}

function summary() {
  const next = boards.find((b,i)=>i>board.level && !finished(b)) || boards.find(b=>!finished(b))
  const score = state.score
  const total = board.cells.filter(cell=>cell.letter).length
  sheet('Nível completo!',`
    <div class="total">${icon('star')} ${score} pontos</div>
    <p>${board.words.length} palavras · ${total} casas preenchidas</p>
    <button class="primary" id="advance">${next?'Jogar nível '+(next.level+1):'Ver todos os níveis'} ${icon('arrow')}</button>
    <button id="replay">Jogar este nível de novo</button>`,'summary')
  $('#advance').onclick = () => {
    dialog.close()
    if (next) load(next.level)
    else $('#level').click()
  }
  $('#replay').onclick = () => { dialog.close(); load(board.level,true) }
  if (motion) {
    const burst = document.createElement('div')
    burst.className = 'confetti'
    for (let i = 0; i < 18; i++) {
      const petal = document.createElement('i')
      petal.style.background = ['#ff8144','#ffbf48','#269185'][i % 3]
      petal.style.setProperty('--dx', (i % 2 ? 1 : -1) * (65 + Math.random()*90) + 'px')
      petal.style.setProperty('--dy', Math.random()*80 - 45 + 'px')
      burst.append(petal)
    }
    $('#content').append(burst)
  }
}
function finished(b) {
  const s = progress.rounds[b.level]
  return s && complete(b,s)
}
function notebook() {
  const total = progress.words.length
  const days = streak(progress)
  sheet('Meu caderno', `<div class="stats"><div>${icon('fire')} ${days} ${days===1?'dia':'dias'} em sequência</div>
    <div>${icon('book')} ${total} ${total===1?'palavra':'palavras'}</div></div>
    <p>Complete uma palavra por dia para manter a sequência. Seu progresso fica neste navegador.</p>` +
    (total ? [...progress.words].reverse().map(word =>
      `<button class="listWord" data-word="${word}">${word}<span lang="es">${entries.get(word).meaning}</span>${icon('arrow')}</button>`).join('')
      : '<div class="empty">Suas palavras vão aparecer aqui depois da primeira palavra.</div>'))
  for (const btn of dialog.querySelectorAll('[data-word]')) btn.onclick = () => {
    const pos = dialog.scrollTop
    const entry = entries.get(btn.dataset.word)
    sheet('Revisão', card(entry)+'<button class="primary" id="back">Voltar ao caderno</button>')
    wireAudio(entry)
    $('#back').onclick = () => { notebook(); dialog.scrollTop = pos }
  }
}
$('#streak').onclick = $('#notebook').onclick = notebook
load(progress.level)
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => flash('Jogo offline indisponível neste navegador.'))
