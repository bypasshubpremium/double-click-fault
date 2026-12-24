import test from 'node:test'
import assert from 'node:assert/strict'
import { addStep, emptyWheel, enoughSteps, runPauseMs, tailLimit, wheelSteps, wheelSummary, wheelVerdict } from '../wheel.js'

const roll = (deltas, wheel = emptyWheel(), from = 0) => deltas.reduce((state, delta, index) => addStep(state, delta, from + index * 100), wheel)
const down = (count) => Array(count).fill(100)

test('a steady roll has no wrong steps', () => {
  assert.deepEqual(wheelSummary(roll(down(25))), { total: 25, wrong: 0 })
})

test('a sideways only event is not a step', () => {
  assert.deepEqual(addStep(emptyWheel(), 0, 5), emptyWheel())
})

test('steps against the run are wrong', () => {
  const wheel = roll([...down(10), -100, ...down(10), -100])
  assert.deepEqual(wheelSummary(wheel), { total: 22, wrong: 2 })
  assert.deepEqual(wheelSteps(wheel).filter((step) => step.wrong).map((step) => step.direction), ['up', 'up'])
})

test('a wrong first step is still the odd one out', () => {
  const wheel = roll([-3, 3, 3, 3])
  assert.deepEqual(wheelSummary(wheel), { total: 4, wrong: 1 })
  assert.deepEqual(wheelSteps(wheel).map((step) => step.wrong), [true, false, false, false])
})

test('turning round after a pause starts a new run, not a fault', () => {
  const first = roll(down(10))
  const second = roll(Array(10).fill(-100), first, 900 + runPauseMs)
  assert.deepEqual(wheelSummary(second), { total: 20, wrong: 0 })
  assert.equal(wheelSteps(second).length, 10)
})

test('wrong steps from an earlier run are kept', () => {
  const first = roll([100, 100, -100, 100])
  const second = roll(down(3), first, 300 + runPauseMs)
  assert.deepEqual(wheelSummary(second), { total: 7, wrong: 1 })
})

test('tiny and huge deltas count by their sign only', () => {
  const wheel = roll([-0.5, -100000, -1])
  assert.deepEqual(wheelSteps(wheel).map((step) => step.direction), ['up', 'up', 'up'])
})

test('a long run keeps a short tail and full counts', () => {
  const wheel = roll(down(5000))
  assert.equal(wheelSteps(wheel).length, tailLimit)
  assert.deepEqual(wheelSummary(wheel), { total: 5000, wrong: 0 })
})

test('adding a step leaves the wheel it was given alone', () => {
  const start = emptyWheel()
  addStep(start, 100, 0)
  assert.deepEqual(start, emptyWheel())
})

test('the verdict waits for enough steps', () => {
  assert.match(wheelVerdict({ total: 0, wrong: 0 }).text, /^Not enough steps yet/)
  assert.equal(wheelVerdict({ total: enoughSteps - 1, wrong: 3 }).level, 'wait')
  assert.equal(wheelVerdict({ total: enoughSteps, wrong: 0 }).level, 'good')
  assert.equal(wheelVerdict({ total: enoughSteps, wrong: 1 }).level, 'worn')
  assert.match(wheelVerdict({ total: 40, wrong: 3 }).text, /3 of 40 steps/)
})
