/** A pause this long ends a run, so the wheel can be turned the other way. */
export const runPauseMs = 1500

/** Steps needed before the verdict says anything. */
export const enoughSteps = 20

/** How many recent steps are kept for display. */
export const tailLimit = 40

/** @typedef {'up' | 'down'} Direction */

/**
 * @typedef {object} Wheel
 * @property {Direction[]} tail latest steps of the current run
 * @property {Direction | null} first first direction of the current run
 * @property {number} up
 * @property {number} down
 * @property {number} pastTotal steps in finished runs
 * @property {number} pastWrong wrong steps in finished runs
 * @property {number | null} at time of the last step
 */

/** @returns {Wheel} */
export const emptyWheel = () => ({ tail: [], first: null, up: 0, down: 0, pastTotal: 0, pastWrong: 0, at: null })

/**
 * @param {Wheel} wheel
 * @returns {{ total: number, wrong: number }} counts over every run
 */
export const wheelSummary = ({ up, down, pastTotal, pastWrong }) => ({ total: pastTotal + up + down, wrong: pastWrong + Math.min(up, down) })

function closeRun(wheel) {
  const { total, wrong } = wheelSummary(wheel)
  return { ...emptyWheel(), pastTotal: total, pastWrong: wrong }
}

/**
 * @param {Wheel} wheel
 * @param {number} deltaY a WheelEvent.deltaY value; only its sign matters
 * @param {number} time
 * @returns {Wheel}
 */
export function addStep(wheel, deltaY, time) {
  if (!deltaY) return wheel
  const base = wheel.at !== null && time - wheel.at >= runPauseMs ? closeRun(wheel) : wheel
  const direction = deltaY < 0 ? 'up' : 'down'
  return {
    ...base,
    tail: [...base.tail, direction].slice(-tailLimit),
    first: base.first ?? direction,
    [direction]: base[direction] + 1,
    at: time,
  }
}

function oddOneOut({ up, down, first }) {
  if (up !== down) return up < down ? 'up' : 'down'
  return first === 'up' ? 'down' : 'up'
}

/**
 * @param {Wheel} wheel
 * @returns {{ direction: Direction, wrong: boolean }[]} the latest steps of the current run
 */
export function wheelSteps(wheel) {
  const odd = oddOneOut(wheel)
  return wheel.tail.map((direction) => ({ direction, wrong: direction === odd }))
}

/**
 * @param {{ total: number, wrong: number }} summary
 * @returns {{ level: 'wait' | 'good' | 'worn', text: string }}
 */
export function wheelVerdict({ total, wrong }) {
  if (total < enoughSteps) return { level: 'wait', text: `Not enough steps yet: ${total} of ${enoughSteps}.` }
  if (wrong === 0) return { level: 'good', text: `No steps in the wrong direction in ${total} steps.` }
  return { level: 'worn', text: `${wrong} of ${total} steps went the wrong way. Unless you turned back yourself, the wheel is worn or dirty.` }
}
