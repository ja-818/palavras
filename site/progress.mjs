// Count local calendar days, including on a trip across a daylight-saving change.
export function dayNumber(date = new Date()) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
}

export function streak(progress, day = dayNumber()) {
  return day - progress.lastDay > 1 ? 0 : progress.days
}

export function study(progress, word, day = dayNumber()) {
  if (progress.lastDay !== day) {
    progress.days = streak(progress, day) + 1
    progress.lastDay = day
  }
  if (!progress.words.includes(word)) progress.words.push(word)
}

export function normalize(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
}

export function read() {
  try {
    const saved = JSON.parse(localStorage.getItem('brisa-v2'))
    if (saved && Array.isArray(saved.words)) return saved
    const old = JSON.parse(localStorage.getItem('brisa-v1'))
    if (Array.isArray(old?.words)) return { days: old.days, lastDay: old.lastDay, words: old.words, rounds: {}, level: 0 }
  } catch {}
  return { days: 0, words: [], rounds: {}, level: 0 }
}

export function save(progress) {
  try {
    localStorage.setItem('brisa-v2', JSON.stringify(progress))
    return true
  } catch {
    return false
  }
}
