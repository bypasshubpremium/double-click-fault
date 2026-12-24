import test from 'node:test'
import assert from 'node:assert/strict'
import { buttonNames, emptyButton, enough, gapLimit, press, release, shortMs, verdict } from '../clicks.js'

const click = (button, down, held = 90) => release(press(button, down), down + held)
const slow = (count, button = emptyButton(), from = 0) => Array.from({ length: count }, (_, index) => from + index * 1000).reduce((state, time) => click(state, time), button)

test('the five mouse buttons are named in browser order', () => {
  assert.deepEqual(buttonNames, ['Left', 'Middle', 'Right', 'Back', 'Forward'])
})

test('a gap runs from letting go to the next press', () => {
  const button = press(click(emptyButton(), 0, 100), 1100)
  assert.equal(button.presses, 2)
  assert.deepEqual(button.gaps, [{ ms: 1000, short: false }])
  assert.equal(button.shortest, 1000)
})

test('the first press has no gap', () => {
  const button = press(emptyButton(), 500)
  assert.deepEqual(button.gaps, [])
  assert.equal(button.shortest, null)
})

test('a press soon after letting go is marked short', () => {
  const button = press(click(emptyButton(), 0, 100), 112)
  assert.equal(button.short, 1)
  assert.equal(button.shortest, 12)
  assert.deepEqual(button.gaps, [{ ms: 12, short: true }])
})

test('the threshold itself is not short', () => {
  const after = (gap) => press(click(emptyButton(), 0, 100), 100 + gap).short
  assert.equal(after(shortMs - 1), 1)
  assert.equal(after(shortMs), 0)
})

test('a press with no release between gives no gap', () => {
  const button = press(press(emptyButton(), 0), 10)
  assert.equal(button.presses, 2)
  assert.deepEqual(button.gaps, [])
})

test('a clock that runs backwards counts as no time at all', () => {
  const button = press(click(emptyButton(), 1000, 100), 900)
  assert.deepEqual(button.gaps, [{ ms: 0, short: true }])
})

test('pressing does not change the button it was given', () => {
  const start = emptyButton()
  press(start, 0)
  release(start, 5)
  assert.deepEqual(start, emptyButton())
})

test('only the latest gaps are kept while all presses are counted', () => {
  const button = slow(10000)
  assert.equal(button.presses, 10000)
  assert.equal(button.gaps.length, gapLimit)
})

test('too few slow clicks give no verdict', () => {
  assert.equal(verdict(emptyButton()).level, 'wait')
  assert.match(verdict(emptyButton()).text, /^Not enough clicks yet/)
  assert.equal(verdict(slow(enough - 1)).level, 'wait')
  assert.match(verdict(slow(enough - 1)).text, new RegExp(`${enough - 1} of ${enough}`))
})

test('short gaps are reported while still waiting, and do not count as slow clicks', () => {
  const bounced = press(slow(enough - 1), (enough - 2) * 1000 + 95)
  assert.equal(verdict(bounced).level, 'wait')
  assert.match(verdict(bounced).text, /1 short gap/)
})

test('enough slow clicks with no short gap pass', () => {
  assert.equal(verdict(slow(enough)).level, 'good')
})

test('one short gap asks for more, two call the button worn', () => {
  const bounce = (button, at) => click(click(button, at), at + 95)
  const once = bounce(slow(enough), 100000)
  assert.equal(verdict(once).level, 'watch')
  const twice = bounce(once, 200000)
  assert.equal(verdict(twice).level, 'worn')
  assert.match(verdict(twice).text, /2 of \d+ presses/)
})
