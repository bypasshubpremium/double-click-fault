/** MouseEvent.button numbers, in order. */
export const buttonNames = Object.freeze(['Left', 'Middle', 'Right', 'Back', 'Forward'])

/** A press that follows a release sooner than this was not a deliberate second click. */
export const shortMs = 80

/** Slow clicks needed before the verdict says anything. */
export const enough = 20

/** How many recent gaps are kept for display. */
export const gapLimit = 24

/**
 * @typedef {object} Button
 * @property {number} presses
 * @property {number} short presses that came too soon after a release
 * @property {{ ms: number, short: boolean }[]} gaps the latest gaps, oldest first
 * @property {number | null} shortest
 * @property {number | null} releasedAt
 */

/** @returns {Button} */
export const emptyButton = () => ({ presses: 0, short: 0, gaps: [], shortest: null, releasedAt: null })

/**
 * @param {Button} button
 * @param {number} time in milliseconds
 * @returns {Button}
 */
export function press(button, time) {
  const presses = button.presses + 1
  if (button.releasedAt === null) return { ...button, presses }
  const ms = Math.max(0, time - button.releasedAt)
  const short = ms < shortMs
  return {
    presses,
    short: button.short + Number(short),
    gaps: [...button.gaps, { ms, short }].slice(-gapLimit),
    shortest: Math.min(button.shortest ?? ms, ms),
    releasedAt: null,
  }
}

/**
 * @param {Button} button
 * @param {number} time
 * @returns {Button}
 */
export const release = (button, time) => ({ ...button, releasedAt: time })

/**
 * @param {Button} button
 * @returns {{ level: 'wait' | 'good' | 'watch' | 'worn', text: string }}
 */
export function verdict({ presses, short }) {
  const slow = presses - short
  if (slow < enough) {
    const soFar = short ? ` ${short} short ${short === 1 ? 'gap' : 'gaps'} so far.` : ''
    return { level: 'wait', text: `Not enough clicks yet: ${slow} of ${enough} slow clicks.${soFar}` }
  }
  if (short === 0) return { level: 'good', text: `No sign of double clicking by itself in ${presses} presses. A rare fault can still slip through.` }
  if (short === 1) return { level: 'watch', text: 'One press came suspiciously soon after letting go. Keep clicking slowly. If it happens again, the switch is wearing out.' }
  return { level: 'worn', text: `Likely worn: ${short} of ${presses} presses came less than ${shortMs} ms after letting go.` }
}
