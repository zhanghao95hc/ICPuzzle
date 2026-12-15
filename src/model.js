import { expertLevels } from './expert.js'

// A test clocks a copy of the registers so measuring never edits a draft.
export const letters = 'ABCD'
export const dataLine = '001011001010'
export const busSources = ['010110111111', '010011111111', '001110111111', '011101110111']
export const busTarget = '001001011100'
export const sampleTargets = ['1100', '0101']
export const sleepTargets = ['010', '101']
export const ids = (n) => Array.from({ length: n }, (_, i) => i)
export const reverse = (s) => [...s].reverse().join('')
const toggle = (s, i) => s.slice(0, i) + (s[i] === '1' ? '0' : '1') + s.slice(i + 1)
const replace = (arr, i, v) => arr.map((x, j) => (i === j ? v : x))
const validIndex = (n, max) => Number.isInteger(n) && n >= 0 && n < max
const rotate = (s, n) => s.slice(s.length - n) + s.slice(0, s.length - n)

export const pressKey = (s, i) => toggle(toggle(s, i), (i + 1) % 4)
export const probe = (s) => '0' + s.slice(0, 3)
export function sample(data, clock) {
  const read = ['', '']
  const edges = [...clock].map((val, i) => {
    if (val === (clock[i - 1] ?? '0')) return null
    const kind = val === '1' ? 0 : 1
    read[kind] += data[i]
    return kind
  })
  return { read, edges }
}

export const connected = (s) => s.map((t) => (t >= 12 ? -1 : t))
export const drive = (source, delay) => (delay === -1 ? '1'.repeat(source.length) : rotate(source, delay))
export function bus(inputs) {
  const signals = inputs.map((delay, i) => drive(busSources[i], delay))
  return ids(busTarget.length)
    .map((i) => (signals.some((s) => s[i] === '0') ? '0' : '1'))
    .join('')
}

// The display starts its scan one column later on each successive row.
// Repair is verified from three sets of parity checks and a four-bit budget.
const picture = [
  '00000000',
  '01100110',
  '11111111',
  '10111111',
  '11111111',
  '01111110',
  '00111100',
  '00011000',
]
const rom = picture.map(rotate).join('')
const damaged = [3, 17, 29, 46].reduce(toggle, rom)
export const unskew = (bits) =>
  ids(8)
    .map((i) => rotate(bits.slice(8 * i, 8 * i + 8), 8 - i))
    .join('')
export const diagonal = (i) => ((i % 8) - Math.floor(i / 8) + 8) % 8
export function parity(bits) {
  const flags = [Array(8).fill(0), Array(8).fill(0), Array(8).fill(0)]
  for (let i = 0; i < 64; i++) {
    if (bits[i] !== rom[i]) {
      flags[0][Math.floor(i / 8)] ^= 1
      flags[1][i % 8] ^= 1
      flags[2][diagonal(i)] ^= 1
    }
  }
  return flags
}
export const marked = (bits) => [...bits].reduce((n, c, i) => n + Number(c !== damaged[i]), 0)
export const errorsLeft = (bits) =>
  parity(bits)
    .flat()
    .reduce((n, c) => n + c, 0)

export const tapes = ['0001', sampleTargets[1], busTarget.slice(-4), picture[3].slice(0, 4)]
export const names = ['夜灯', '回铃', '总线', '显存']
export const tapeBits = (card) => (card > 0 ? tapes[card - 1] : reverse(tapes[-card - 1]))
export function connect(order) {
  const joined = order.map(tapeBits).join('')
  const data = joined.slice(0, 8)
  const clock = joined.slice(8)
  return { data, clock, ...sample(data, clock) }
}

const matches = (read, targets) => read.every((s, i) => s === targets[i])
const nightLevels = [
  {
    start: '1110',
    valid: (s) => typeof s === 'string' && /^[01]{4}$/.test(s) && [...s].filter(Number).length % 2 === 1,
    move: (s, i) => (validIndex(i, 4) ? pressKey(s, i) : s),
    pass: (s) => probe(s) === '0000',
  },
  {
    start: '000000000000',
    valid: (s) => typeof s === 'string' && /^[01]{12}$/.test(s),
    move: (s, i) => (validIndex(i, 12) ? toggle(s, i) : s),
    pass: (s) => matches(sample(dataLine, s).read, sampleTargets),
  },
  {
    // Adding 12 disconnects the driver without losing its phase.
    start: [0, 0, 0, 0],
    valid: (s) => Array.isArray(s) && s.length === 4 && s.every((x) => validIndex(x, 24)),
    move: (s, { i, dir }) => {
      if (!validIndex(i, 4) || ![-1, 0, 1].includes(dir)) return s
      if (!dir) return replace(s, i, (s[i] + 12) % 24)
      return s[i] < 12 ? replace(s, i, (s[i] + dir + 12) % 12) : s
    },
    pass: (s) => bus(connected(s)) === busTarget,
  },
  {
    start: damaged,
    valid: (s) => typeof s === 'string' && /^[01]{64}$/.test(s) && marked(s) <= 4,
    move: (s, i) => (!validIndex(i, 64) || (s[i] === damaged[i] && marked(s) >= 4) ? s : toggle(s, i)),
    pass: (s) => marked(s) === 4 && !errorsLeft(s),
  },
  {
    start: [1, 2, 3, 4],
    valid: (s) =>
      Array.isArray(s) &&
      s.length === 4 &&
      s.every(Number.isInteger) &&
      s.map(Math.abs).sort().join() === '1,2,3,4',
    move: (s, { i, j }) => {
      if (!validIndex(i, 4)) return s
      if (j === undefined) return replace(s, i, -s[i])
      if (!validIndex(j, 4) || i === j) return s
      return replace(replace(s, i, s[j]), j, s[i])
    },
    pass: (s) => matches(connect(s).read, sleepTargets),
  },
]
export const split = nightLevels.length
export const levels = [...nightLevels, ...expertLevels]
export const progress = (game, i) => (i < split ? game.cleared : split + game.advanced)
export const unlocked = (game, i) => validIndex(i, levels.length) && i <= progress(game, i)
export const complete = (game, i) =>
  i < split
    ? { ...game, cleared: Math.max(game.cleared, i + 1) }
    : { ...game, advanced: Math.max(game.advanced, i - split + 1) }
export const SAVE = 'silicon.night.v1'
export const emptyGame = () => ({
  current: 0,
  cleared: 0,
  advanced: 0,
  history: levels.map((l) => [l.start]),
  hints: levels.map(() => 0),
  mute: false,
  armed: false,
  off: false,
})

export function restore(raw) {
  const clean = emptyGame()
  try {
    const saved = JSON.parse(raw)
    if (!saved || !validIndex(saved.cleared, split + 1)) return clean
    clean.cleared = saved.cleared
    if (validIndex(saved.advanced, expertLevels.length + 1)) clean.advanced = saved.advanced
    clean.current = unlocked(clean, saved.current) ? saved.current : 0
    clean.mute = !!saved.mute
    levels.forEach((l, i) => {
      const h = saved.history?.[i]
      if (Array.isArray(h) && h.length && h.length <= 100 && h.every(l.valid)) clean.history[i] = h
      if (validIndex(saved.hints?.[i], 4)) clean.hints[i] = saved.hints[i]
    })
    clean.armed = clean.current === 4 && saved.armed === true && levels[4].pass(clean.history[4].at(-1))
    clean.off = !clean.armed && clean.cleared === 5 && clean.current === 4 && saved.off === true
  } catch {
    return emptyGame()
  }
  return clean
}

export function revise(game, board) {
  const { current, history } = game
  const h = history[current]
  const next = board === null ? (h.length > 1 ? h.slice(0, -1) : h) : [...h.slice(-99), board]
  return { ...game, armed: false, history: replace(history, current, next) }
}
