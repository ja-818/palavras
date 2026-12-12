import { read, save, streak, normalize } from './progress.mjs'
import { levels, entries, grade, start, submit, reveal } from './game.mjs'

const $ = selector => document.querySelector(selector)
const icon = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`
const dialog = $('dialog')
const progress = read()
let round = progress.rounds[progress.level] || start(progress)
let noticeTimer, warned = false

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

function bars(index) {
  return `<span class="bars" aria-hidden="true">${[0,1,2].map(i =>
    `<i style="height:${6 + i*5}px;opacity:${i <= index ? 1 : .22}"></i>`).join('')}</span>`
}

function renderInput() {
  $('#input').innerHTML = round.input.map((letter, i) => {
    const locked = round.fixed.includes(i)
    const style = locked ? 'locked' : round.cursor === i ? 'active' : ''
    return `<button class="${style}" data-index="${i}" aria-label="Letra ${i+1} ${letter}" ${locked ? 'disabled' : ''}>${letter}</button>`
  }).join('')
  persist()
}

const label = { correct: 'lugar certo', moved: 'outro lugar', absent: 'ausente' }
function render() {
  const { level } = progress
  const { word, guesses, done } = round
  const { example, meaning } = entries.get(word)
  const attempt = Math.min(6, guesses.length + (done ? 0 : 1))
  $('main').dataset.count = guesses.length
  $('#streak span').textContent = streak(progress)
  $('#level').innerHTML = `${bars(level)} ${levels[level]} ${icon('down')}`
  $('#tries').innerHTML = `Tentativa ${attempt} de 6 <div class="steps">${'<i></i>'.repeat(attempt)}${'<b></b>'.repeat(6-attempt)}</div>`
  let title = 'Dica em espanhol', clue = meaning
  if (level === 1 && !round.hint || level === 2 && round.hint) {
    title = 'Complete a frase'
    clue = example.replace(new RegExp(word, 'i'), '_____')
  } else if (level === 2) {
    title = 'Cinco letras'
    clue = 'Qual é a palavra?'
  }
  $('#clue').innerHTML = `<div class="eyebrow"><i></i>${title}<i></i></div>
    <div class="prompt ${clue.length > 16 ? 'sentence' : ''}" lang="${title === 'Dica em espanhol' ? 'es' : 'pt-BR'}">${clue[0].toUpperCase()+clue.slice(1)}</div>`

  const best = {}
  const priority = ['absent','moved','correct']
  $('#history').innerHTML = guesses.map(guess => {
    const marks = grade(guess, word)
    const tiles = marks.map((mark, i) => {
      const key = guess[i]
      if (priority.indexOf(mark) > priority.indexOf(best[key])) best[key] = mark
      return `<span class="${mark}" aria-label="${key}, ${label[mark]}">${key}</span>`
    })
    return `<div>${tiles.join('')}</div>`
  }).join('')
  for (const key of $('#keys').querySelectorAll('button')) key.className = best[key.dataset.key] || ''
  const canReveal = round.fixed.length < 3-level && [...normalize(word)].some((key, i) =>
    !round.fixed.includes(i) && !guesses.some(g => g[i] === key))
  const firstHint = level && !round.hint
  $('#reveal span').textContent = firstHint ? (level === 1 ? 'Ver em espanhol' : 'Ver frase') :
    canReveal ? 'Revelar letra' : 'Sem mais dicas'
  $('#reveal').disabled = !firstHint && !canReveal
  renderInput()
  if (done) result()
}

function type(key) {
  if (dialog.open || round.done) return
  const {input, fixed, cursor} = round
  if (key === 'Enter') {
    const error = submit(progress)
    if (error) {
      flash(error)
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
        $('#input').animate({transform:['translateX(0)','translateX(-5px)','translateX(5px)','translateX(0)']}, 200)
    } else {
      $('#notice').classList.remove('visible')
      render()
    }
    return
  }
  if (key === 'Backspace') {
    let i = cursor < 0 ? 4 : cursor
    while (i >= 0 && (!input[i] || fixed.includes(i))) i--
    if (i < 0) return
    round.cursor = i
    input[i] = ''
  } else if (cursor >= 0) {
    input[cursor] = key
    round.cursor = input.indexOf('', cursor + 1)
    if (round.cursor < 0) round.cursor = input.indexOf('')
  }
  renderInput()
}

$('#input').onclick = e => {
  const cell = e.target.closest('[data-index]')
  if (!cell || cell.disabled) return
  round.cursor = Number(cell.dataset.index)
  renderInput()
}
for (const letters of ['QWERTYUIOP','ASDFGHJKL','ZXCVBNM']) {
  const row = document.createElement('div')
  for (const key of letters) {
    row.innerHTML += `<button data-key="${key}">${key}</button>`
  }
  $('#keys').append(row)
}
$('#keys div:last-child').innerHTML += `<button data-key="Backspace" aria-label="Apagar">${icon('del')}</button>`
$('#keys').onclick = event => {
  const button = event.target.closest('button')
  if (button) type(button.dataset.key)
}
$('#enter').onclick = () => type('Enter')
document.addEventListener('keydown', event => {
  if (dialog.open || event.metaKey || event.ctrlKey || event.altKey) return
  let key = event.key
  if (key === 'Enter' && event.target.matches('button:focus-visible') && !event.target.closest('#keys')) return
  if (!['Backspace','Enter'].includes(key)) {
    key = normalize(key)
    if (!/^[A-Z]$/.test(key)) return
    if (event.target instanceof HTMLButtonElement) event.target.blur()
  }
  event.preventDefault()
  type(key)
})
$('#reveal').onclick = () => {
  if (progress.level && !round.hint) round.hint = true
  else reveal(round)
  render()
}

function sheet(title, html, kind = '') {
  dialog.className = kind
  $('#content').innerHTML = `<h2 id="title">${title}</h2>${html}`
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
dialog.oncancel = e => { if (round.done) e.preventDefault() }
dialog.onclick = event => {
  if (event.target === dialog && !round.done) {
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
$('#level').onclick = () => {
  const descriptions = ['Espanhol · 3 letras','Frase · 2 letras','Sem pista inicial · 1 letra']
  sheet('Escolha o nível', levels.map((name,i) => `
    <button class="option ${progress.level === i ? 'selected' : ''}" data-level="${i}">
      ${bars(i)}<span>${name}<small>${descriptions[i]} de ajuda</small></span>${progress.level===i?icon('check'):''}
    </button>`).join('')+'<p>Cada nível guarda a sua partida.</p>')
  for (const btn of dialog.querySelectorAll('[data-level]')) btn.onclick = () => {
    progress.level = Number(btn.dataset.level)
    round = progress.rounds[progress.level] || start(progress)
    dialog.close()
    render()
  }
}
$('#how').onclick = () => {
  sheet('Como jogar', `
    <p>Descubra a palavra em português. São <strong>5 letras e 6 tentativas</strong>. Use o teclado e toque em Confirmar.</p>
    <div class="example"><i class="correct">A</i> Letra no lugar certo</div>
    <div class="example"><i class="moved">B</i> Letra em outro lugar</div>
    <div class="example"><i class="absent">C</i> Letra que não aparece mais</div>
    <p>Escreva sem acentos. Use C para Ç. Vale testar qualquer combinação, mesmo sem saber a palavra.</p>
    <p>Toque em uma letra para trocá-la. Use ${icon('bulb')} se precisar de ajuda.</p>
    <details lang="es"><summary>Cómo jugar en español</summary>
    <p>Adivina la palabra en portugués en seis intentos. El azul verdoso marca un acierto, el naranja indica otra posición y el gris descarta esa copia de la letra. Puedes probar cualquier combinación sin tildes y escribir C por Ç.</p>
    <p>La bombilla te da pistas. El libro guarda las palabras que ya viste para repasarlas y escuchar su pronunciación.</p></details>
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
      <div>${example.replace(new RegExp(word, 'i'), '<strong>$&</strong>')}</div>
      <button class="listen">${icon('sound')} Ouvir frase</button>
    </div></article>`
}
function wireAudio(entry) {
  $('.audio').onclick = () => speak(entry.word)
  $('.listen').onclick = () => speak(entry.example)
}
function result() {
  const won = round.guesses.at(-1) === normalize(round.word)
  const entry = entries.get(round.word)
  sheet(won ? icon('flower') + 'Acertou!' + icon('flower') : 'A palavra era…', `
    <small>${won ? 'Em '+round.guesses.length+(round.guesses.length===1?' tentativa':' tentativas') : 'Vamos aprender juntos?'}</small>
    ${card(entry)}
    <div class="saved">${icon('book')} No seu caderno · ${progress.words.length} de ${entries.size}</div>
    <button class="primary" id="next">Próxima palavra ${icon('arrow')}</button>`, 'result')
  if (won) {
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
  wireAudio(entry)
  $('#next').onclick = () => {
    dialog.close()
    round = start(progress)
    render()
  }
}
function notebook() {
  const count = progress.words.length
  const days = streak(progress)
  sheet('Meu caderno', `<div class="stats"><div>${icon('fire')} ${days} ${days===1?'dia':'dias'} em sequência</div>
    <div>${icon('book')} ${count}/${entries.size}</div></div>
    <p>Complete uma rodada por dia para manter a sequência. Seu progresso fica neste navegador.</p>` +
    (count ? [...progress.words].reverse().map(word =>
      `<button class="listWord" data-word="${word}">${word}<span lang="es">${entries.get(word).meaning}</span>${icon('arrow')}</button>`).join('')
      : '<div class="empty">Suas palavras vão aparecer aqui depois da primeira rodada.</div>'))
  for (const btn of dialog.querySelectorAll('[data-word]')) btn.onclick = () => {
    const pos = dialog.scrollTop
    const entry = entries.get(btn.dataset.word)
    sheet('Revisão', card(entry)+'<button class="primary" id="back">Voltar ao caderno</button>')
    wireAudio(entry)
    $('#back').onclick = () => { notebook(); dialog.scrollTop = pos }
  }
}
$('#streak').onclick = $('#notebook').onclick = notebook
render()
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => flash('Jogo offline indisponível neste navegador.'))
