import { buttonNames, emptyButton, press, release, verdict } from './clicks.js'
import { addStep, emptyWheel, wheelSteps, wheelSummary, wheelVerdict } from './wheel.js'

const usualButtons = [0, 1, 2]
const arrows = { up: '↑', down: '↓' }

const byId = (id) => document.getElementById(id)
const write = (id, text) => {
  if (byId(id).textContent !== text) byId(id).textContent = text
}

let buttons = buttonNames.map(emptyButton)
let wheel = emptyWheel()
let rows = new Map()
let pointerType = 'mouse'
const down = new Set()

function element(tag, className, text = '') {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}

function addRow(index) {
  const row = element('section', 'result')
  const facts = element('p', 'facts')
  const verdictText = element('p', 'verdict')
  const gaps = element('ol', 'gaps')
  verdictText.setAttribute('role', 'status')
  gaps.setAttribute('aria-label', `${buttonNames[index]} button gaps in milliseconds, newest last`)
  row.append(element('h3', '', `${buttonNames[index]} button`), facts, verdictText, gaps)
  row.dataset.button = String(index)
  const after = [...byId('rows').children].find((other) => Number(other.dataset.button) > index)
  byId('rows').insertBefore(row, after ?? null)
  rows = new Map(rows).set(index, { facts, verdictText, gaps })
}

function paintRow(index) {
  if (!rows.has(index)) addRow(index)
  const { facts, verdictText, gaps } = rows.get(index)
  const button = buttons[index]
  const shortest = button.shortest === null ? 'none yet' : `${Math.round(button.shortest)} ms`
  const { level, text } = verdict(button)
  facts.textContent = `Presses: ${button.presses}. Shortest gap: ${shortest}.`
  verdictText.dataset.level = level
  if (verdictText.textContent !== text) verdictText.textContent = text
  gaps.replaceChildren(...button.gaps.map(({ ms, short }) => element('li', short ? 'short' : '', short ? `${Math.round(ms)} ms, short` : String(Math.round(ms)))))
}

const change = (index, next) => {
  buttons = buttons.map((button, at) => (at === index ? next : button))
  paintRow(index)
}

function onDown(event) {
  event.preventDefault()
  byId('touch-note').hidden = pointerType !== 'touch'
  if (pointerType === 'touch' || !buttons[event.button]) return
  down.add(event.button)
  change(event.button, press(buttons[event.button], event.timeStamp))
}

function onUp(event) {
  if (!down.delete(event.button)) return
  event.preventDefault()
  change(event.button, release(buttons[event.button], event.timeStamp))
}

function clearClicks() {
  buttons = buttonNames.map(emptyButton)
  down.clear()
  rows = new Map()
  byId('rows').replaceChildren()
  usualButtons.forEach(paintRow)
}

function paintWheel() {
  const summary = wheelSummary(wheel)
  const { level, text } = wheelVerdict(summary)
  const steps = wheelSteps(wheel).map(({ direction, wrong }) => element('li', wrong ? 'wrong' : '', wrong ? `${arrows[direction]} wrong` : arrows[direction]))
  byId('tape').replaceChildren(...steps)
  write('wheel-count', `Steps: ${summary.total}. Wrong way: ${summary.wrong}.`)
  write('wheel-verdict', text)
  byId('wheel-verdict').dataset.level = level
}

function onWheel(event) {
  if (event.ctrlKey) return
  event.preventDefault()
  wheel = addStep(wheel, event.deltaY, event.timeStamp)
  paintWheel()
}

const pad = byId('pad')
pad.addEventListener('pointerdown', (event) => {
  pointerType = event.pointerType
})
pad.addEventListener('mousedown', onDown)
window.addEventListener('mouseup', onUp)
for (const type of ['mouseup', 'auxclick', 'contextmenu']) pad.addEventListener(type, (event) => event.preventDefault())
window.addEventListener('blur', () => down.clear())
byId('wheel-area').addEventListener('wheel', onWheel, { passive: false })
byId('clear-clicks').addEventListener('click', clearClicks)
byId('clear-wheel').addEventListener('click', () => {
  wheel = emptyWheel()
  paintWheel()
})

clearClicks()
paintWheel()
