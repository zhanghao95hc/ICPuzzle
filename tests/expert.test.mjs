import { test } from 'node:test'
import assert from 'node:assert/strict'
import { emptyGame, levels, restore, complete, unlocked, revise, split } from '../src/model.js'
import {
  expertLevels as expert,
  hazards,
  slacks,
  readWindow,
  fifo,
  march,
  logs,
  range,
  samples,
  encode,
  word,
} from '../src/expert.js'
import { records } from '../src/cases.js'

test('06 · Only the two redundant cubes in either order close all six gaps without changing the truth table', () => {
  const l = expert[0]
  const terms = range(81).map((i) => i.toString(3).padStart(4, '0').replaceAll('2', 'X'))
  assert.equal(hazards(l.start).gaps.length, 6)
  assert.equal(hazards('XXXXXXXX').gaps.length, 0)
  assert.equal(l.pass('XXXXXXXX'), false)
  assert.deepEqual(terms.flatMap((a) => terms.map((b) => a + b)).filter(l.pass), ['X00XX1X0', 'X1X0X00X'])
})
test('07 · Unique two-corner timing closure over every valid clock and buffer choice', () => {
  const l = expert[1],
    hits = []
  for (const b of range(9))
    for (const c of range(9))
      for (const m of range(16)) {
        const s = [b, c, m]
        if (l.valid(s) && l.pass(s)) hits.push(s)
      }
  assert.deepEqual(hits, [[4, 2, 9]])
  assert.deepEqual(
    slacks(hits[0]).map(({ setup, hold }) => [setup, hold]),
    [
      [5, 6],
      [3, 6],
      [7, 5],
      [7, 6],
    ],
  )
  assert.equal(l.move(hits[0], { path: 1 }), hits[0])
})
test('08 · 1755 settings include exactly one common read window. Zero slack is allowed.', () => {
  const l = expert[2],
    hits = []
  for (const pre of range(9))
    for (const width of range(15))
      for (const offset of range(13)) {
        if (l.pass([pre, width, offset])) hits.push([pre, width, offset])
      }
  assert.deepEqual(hits, [[4, 4, 2]])
  const r = readWindow(hits[0])
  assert.deepEqual(
    r.rows.map((x) => [x.zero, x.one]),
    [
      [0, 21],
      [11, 1],
    ],
  )
  assert.equal(r.total, 140)
  assert.equal(l.pass([4, 5, 2]), false)
})
test('09 · March reports the first observable mismatch, not just fault coverage', () => {
  const l = expert[3],
    hits = []
  let allDetected = 0,
    legal = 0
  for (const d of range(16))
    for (const mask of range(256)) {
      const s = [d, mask]
      if (!l.valid(s)) continue
      legal++
      assert.equal(march(s, null), null)
      if (logs(s).every((x) => x.code)) allDetected++
      if (l.pass(s)) hits.push(s)
    }
  assert.equal(legal, 2608)
  assert.ok(allDetected > 1)
  assert.deepEqual(hits, [[3, 71]])
  assert.deepEqual(
    logs(hits[0]).map((x) => x.code),
    ['102', '305', '005', '302', '012', '002'],
  )
  assert.equal(l.move(hits[0], { pass: 2, op: 1 }), hits[0])
})
test('10 · Exhaust all 65536 linear maps. Only one Gray wiring and full mask satisfy the probes', () => {
  const l = expert[4],
    hits = []
  for (let packed = 0; packed < 65536; packed++) {
    const wiring = range(4).map((i) => (packed >> (4 * i)) & 15)
    if (!samples.every(([n, v]) => encode(wiring, n) === v)) continue
    for (const mask of range(16)) if (l.pass([...wiring, mask])) hits.push([...wiring, mask])
  }
  assert.deepEqual(hits, [[3, 8, 6, 12, 5]])
  const { codes } = fifo(hits[0])
  for (const r of range(16))
    for (const w of range(16)) {
      assert.equal((codes[r] ^ 5) === codes[w], (w - r + 16) % 16 === 8)
    }
  assert.equal(word(codes[15] ^ codes[0]), '0100')
})
test('Legacy saves keep power state, unlocked stages, settings and undo across both chapters', () => {
  assert.equal(records.length, levels.length)
  const old = { ...emptyGame(), current: 4, cleared: 5, off: true, mute: true }
  delete old.advanced
  old.history = old.history.slice(0, 5)
  old.hints = [1, 1, 0, 0, 2]
  const upgraded = restore(JSON.stringify(old))
  assert.ok(upgraded.off && upgraded.mute)
  assert.equal(upgraded.advanced, 0)
  assert.deepEqual(upgraded.hints, [1, 1, 0, 0, 2, 0, 0, 0, 0, 0])
  assert.deepEqual(upgraded.history.slice(0, 5), old.history)
  assert.equal(upgraded.history.length, 10)
  assert.ok(unlocked(upgraded, split))
  assert.ok(!unlocked(upgraded, split + 1))
  const start = { ...emptyGame(), current: 5 }
  const next = complete(revise(start, 'X00XX1X0'), 5)
  assert.equal(next.cleared, 0)
  assert.ok(unlocked(next, 6) && !unlocked(next, 1))
  assert.deepEqual(restore(JSON.stringify(next)), next)
  assert.equal(revise(next, null).history[5].length, 1)
  const damaged = restore(
    JSON.stringify({ ...next, advanced: 8, current: 9, history: [...next.history.slice(0, 5), ['X']] }),
  )
  assert.equal(damaged.current, 0)
  assert.equal(damaged.history[5][0], expert[0].start)
})
