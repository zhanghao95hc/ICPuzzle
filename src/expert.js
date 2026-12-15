// The five instruments below implement small deterministic design problems.
// Times are ps, bit-line capacitance fF, current µA and voltage mV.
export const range = (n) => Array.from({ length: n }, (_, i) => i)
const index = (i, n) => Number.isInteger(i) && i >= 0 && i < n
const tuple = (s, n) => Array.isArray(s) && s.length === n && s.every(Number.isInteger)
const withValue = (s, i, val) => s.map((v, j) => (i === j ? val : v))
const bits = (n) => n.toString(2).split('1').length - 1
export const word = (n) => n.toString(2).padStart(4, '0')
const bounded = (s, i, delta, max) => {
  if (!index(i, max.length) || Math.abs(delta) !== 1 || !Number.isInteger(delta)) return s
  const next = s[i] + delta
  return index(next, max[i] + 1) ? withValue(s, i, next) : s
}

// 06 · Static-1 hazard in a two-level AND/OR implementation.
// A single-input transition needs one common term high throughout.
export const baseTerms = ['X0X1', '0X00', '1X00', 'X110']
export const grayAxis = ['00', '01', '11', '10']
export const covers = (term, input) => [...term].every((x, i) => x === 'X' || x === input[i])
const vectors = range(16).map(word)
const onSet = vectors.filter((v) => baseTerms.some((term) => covers(term, v)))
const adjacent = onSet.flatMap((a, i) =>
  onSet
    .slice(i + 1)
    .filter((b) => bits(parseInt(a, 2) ^ parseInt(b, 2)) === 1)
    .map((b) => [a, b]),
)
export function hazards(s) {
  const patches = [s.slice(0, 4), s.slice(4)]
  const terms = [...baseTerms, ...patches]
  const errors = vectors.filter((v) => !onSet.includes(v) && patches.some((t) => covers(t, v)))
  const gaps = adjacent.filter(([a, b]) => !terms.some((t) => covers(t, a) && covers(t, b)))
  return { patches, errors, gaps, onSet }
}
const hazard = {
  start: '00000000',
  valid: (s) => typeof s === 'string' && /^[01X]{8}$/.test(s),
  move: (s, i) => (index(i, 8) ? s.slice(0, i) + { 0: '1', 1: 'X', X: '0' }[s[i]] + s.slice(i + 1) : s),
  pass: (s) => {
    const r = hazards(s)
    return !r.errors.length && !r.gaps.length
  },
  fail: (s) => {
    const { errors, gaps } = hazards(s)
    return errors.length ? '误点亮 ' + errors[0] : '仍有 ' + gaps.length + ' 处冒险'
  },
  status: (s, i) => '补丁 ' + (i < 4 ? 'P' : 'Q') + ' · ' + s.slice(i < 4 ? 0 : 4, i < 4 ? 4 : 8),
}

// 07 · Min/max delay bounds include launch clock-to-Q and data path.
// An inserted data buffer costs 18 ps in the slow corner, 12 in the fast.
export const paths = [
  [0, 1, 287, 54],
  [1, 2, 247, 6],
  [2, 0, 243, 5],
  [0, 2, 265, 34],
]
export const pathName = ([from, to]) => 'ABC'[from] + ' → ' + 'ABC'[to]
export function slacks([b, c, mask]) {
  const arrival = [0, b * 10, c * 10]
  return paths.map(([from, to, slow, fast], i) => {
    const skew = arrival[to] - arrival[from],
      buf = (mask >> i) & 1
    return { skew, buf, setup: 300 + skew - 30 - slow - 18 * buf, hold: fast + 12 * buf - 20 - skew }
  })
}
const timing = {
  start: [0, 0, 0],
  valid: (s) => tuple(s, 3) && index(s[0], 9) && index(s[1], 9) && index(s[2], 16) && bits(s[2]) <= 2,
  move: (s, { clk, delta, path }) => {
    if (index(path, 4)) {
      const mask = s[2] ^ (1 << path)
      return bits(mask) > 2 ? s : withValue(s, 2, mask)
    }
    return bounded(s, clk, delta, [8, 8])
  },
  pass: (s) => slacks(s).every((x) => Math.min(x.setup, x.hold) >= 0),
  fail: (s) => {
    const r = slacks(s)
    const i = r.findIndex((x) => x.setup < 0 || x.hold < 0)
    return pathName(paths[i]) + (r[i].setup < 0 ? ' 建立违例' : ' 保持违例')
  },
  status: (s) => '最差余量 ' + Math.min(...slacks(s).flatMap((x) => [x.setup, x.hold])) + ' ps',
  blocked: '最多两枚延迟单元',
}

// 08 · Worst-case read after an opposite previous bit. Integer tenths
// prevent floating-point errors on exactly zero margin.
export const residuals = [28, 20, 14, 10, 7, 5, 4, 3, 2]
export const columns = [
  [25, 34, 2],
  [30, 20, 8],
]
export function readWindow([pre, pulse, trim]) {
  const eq = pre * 10,
    wl = 60 + pulse * 10,
    dac = trim * 2 - 12
  const loss = 10 * (residuals[pre] + 12)
  const rows = columns.map(([i0, i1, offset]) => {
    const lo = loss - i0 * (wl / 10) - 10 * offset
    const hi = i1 * (wl / 10) - loss - 10 * offset
    return { lo: lo / 10, hi: hi / 10, zero: (dac * 10 - lo) / 10, one: (hi - dac * 10) / 10 }
  })
  return { eq, wl, dac, total: eq + wl, rows }
}
const sense = {
  start: [0, 8, 6],
  valid: (s) => tuple(s, 3) && index(s[0], 9) && index(s[1], 15) && index(s[2], 13),
  move: (s, { i, delta }) => bounded(s, i, delta, [8, 14, 12]),
  pass: (s) => {
    const r = readWindow(s)
    return r.total <= 140 && r.rows.every((x) => x.zero >= 0 && x.one >= 0)
  },
  fail: (s) => {
    const { total, rows } = readWindow(s)
    if (total > 140) return '超时 ' + (total - 140) + ' ps'
    const i = rows.findIndex((x) => x.zero < 0 || x.one < 0)
    return 'AB'[i] + ' 列读 ' + (rows[i].zero < 0 ? 0 : 1) + ' 余量不足'
  },
  status: (s) => '读周期 ' + readWindow(s).total + ' / 140 ps',
}

// 09 · One fault per simulated SRAM. Each successful write transition
// may affect another cell. A logger stops at the first mismatched read.
export const faults = [
  { name: '5↓ → 2 清零', cell: 5, edge: 0, effect: 'clear' },
  { name: '2↓ → 5 取反', cell: 2, edge: 0, effect: 'invert' },
  { name: '5 固定为 1', cell: 5, effect: 'stuck' },
  { name: '5↑ → 2 清零', cell: 5, edge: 1, effect: 'clear' },
  { name: '2 无法上升', cell: 2, effect: 'block' },
  { name: '5↑ → 2 取反', cell: 5, edge: 1, effect: 'invert' },
]
export function march([directions, reads], fault) {
  const mem = Array(8).fill(0)
  if (fault?.effect === 'stuck') mem[fault.cell] = 1
  for (let pass = 0; pass < 4; pass++) {
    const old = pass % 2,
      write = 1 - old
    const down = directions & (1 << pass)
    for (let j = 0; j < 8; j++) {
      const addr = down ? 7 - j : j
      if (reads & (1 << (2 * pass)) && mem[addr] !== old) return [pass, 0, addr]
      const effect = fault?.cell === addr ? fault.effect : null
      if (effect !== 'stuck' && !(effect === 'block' && write === 1)) {
        if (effect && mem[addr] !== write && fault.edge === write) {
          const victim = 7 - addr
          mem[victim] = effect === 'clear' ? 0 : mem[victim] ^ 1
        }
        mem[addr] = write
      }
      if (reads & (2 << (2 * pass)) && mem[addr] !== write) return [pass, 1, addr]
    }
  }
  return null
}
export function logs(s) {
  const results = faults.map((f) => march(s, f)?.join('') ?? '')
  return results.map((code, i) => ({
    code,
    unique: !!code && results.indexOf(code) === i && results.lastIndexOf(code) === i,
  }))
}
export const readsUsed = (s) => bits(s[1])
const bist = {
  start: [0, 0],
  valid: (s) => tuple(s, 2) && index(s[0], 16) && index(s[1], 256) && readsUsed(s) <= 4,
  move: (s, { pass, op }) => {
    if (!index(pass, 4) || !index(op, 3)) return s
    if (!op) return withValue(s, 0, s[0] ^ (1 << pass))
    const next = withValue(s, 1, s[1] ^ (1 << (pass * 2 + op - 1)))
    return readsUsed(next) > 4 ? s : next
  },
  pass: (s) => logs(s).every((r) => r.unique),
  fail: (s) => {
    const r = logs(s)
    const miss = r.filter((x) => !x.code).length
    return miss ? '漏检 ' + miss + ' 种故障' : '首错记录有重号'
  },
  status: (s) => '已区分 ' + logs(s).filter((x) => x.unique).length + ' / 6 种',
  blocked: '读预算用完 · 先关一格',
}

// 10 · Linear encoder on a registered 4-bit pointer. The synchronizer
// and bus skew constraints are idealized. Check every possible pointer pair.
export const samples = [
  [2, 10],
  [6, 9],
]
export const encode = (rows, n) => rows.slice(0, 4).reduce((v, m) => v * 2 + (bits(m & n) % 2), 0)
export function fifo(s) {
  const codes = range(16).map((n) => encode(s, n))
  const jumps = range(16).filter((n) => bits(codes[n] ^ codes[(n + 1) % 16]) !== 1)
  const count = new Set(codes).size
  const mismatches = samples.filter(([n, expected]) => codes[n] !== expected)
  let wrong = 0
  for (let r = 0; r < 16; r++)
    for (let w = 0; w < 16; w++) {
      const full = codes[w] === (codes[r] ^ s[4])
      if (full !== (w === (r + 8) % 16)) wrong++
    }
  return { codes, jumps, count, mismatches, wrong }
}
const pointer = {
  start: [8, 4, 2, 1, 0],
  valid: (s) => tuple(s, 5) && s.every((x) => index(x, 16)),
  move: (s, { row, col }) =>
    index(row, 4) && index(col, 5)
      ? col === 4
        ? withValue(s, 4, s[4] ^ (8 >> row))
        : withValue(s, row, s[row] ^ (8 >> col))
      : s,
  pass: (s) => {
    const r = fifo(s)
    return r.count === 16 && !r.jumps.length && !r.mismatches.length && !r.wrong
  },
  fail: (s) => {
    const r = fifo(s)
    if (r.count !== 16) return '编码有重复'
    if (r.jumps.length) return '跨域跳变超过一位'
    if (r.mismatches.length) return '探针 ' + r.mismatches[0][0] + ' 不符'
    return '满标志比较有误'
  },
  status: (s) => '单比特跳变 ' + (16 - fifo(s).jumps.length) + ' / 16',
}
export const expertLevels = [hazard, timing, sense, bist, pointer]
