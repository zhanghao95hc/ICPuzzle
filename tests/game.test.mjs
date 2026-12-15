import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  bus,
  connect,
  levels,
  probe,
  ids,
  parity,
  marked,
  sample,
  tapes,
  restore,
  revise,
  emptyGame,
  unskew,
} from '../src/model.js'

const binary = (n, len) => n.toString(2).padStart(len, '0')
const permutations = (xs) =>
  xs.length ? xs.flatMap((x) => permutations(xs.filter((y) => x !== y)).map((p) => [x, ...p])) : [[]]

test('All ten initial states are valid and unsolved', () => {
  assert.equal(levels.length, 10)
  for (const l of levels) {
    assert.ok(l.valid(l.start))
    assert.equal(l.pass(l.start), false)
  }
})

test('Paired lamp toggles can reach exactly eight odd states but only one samples dark', () => {
  const [l] = levels
  const states = new Set([l.start])
  for (const s of states)
    for (const k of ids(4)) {
      const next = l.move(s, k)
      states.add(next)
      assert.ok(l.valid(next))
      assert.equal(l.move(next, k), s)
    }
  assert.equal(states.size, 8)
  assert.deepEqual([...states].filter(l.pass), [tapes[0]])
  assert.equal(probe(l.move(l.move(l.start, 0), 2)), '0000')
})
test('Clock begins low, does not append an edge, and has one solution in 4096 traces', () => {
  assert.deepEqual(sample('01001', '11001').read, ['01', '0'])
  assert.deepEqual(
    ids(4096)
      .map((i) => binary(i, 12))
      .filter(levels[1].pass),
    ['001010100100'],
  )
})
test('All 13^4 distinct open-drain schedules have one effective solution', () => {
  assert.equal(bus([-1, -1, -1, -1]), '111111111111')
  const settings = ids(13),
    hits = []
  for (const a of settings)
    for (const b of settings)
      for (const c of settings)
        for (const d of settings) {
          if (levels[2].pass([a, b, c, d])) hits.push([a, b, c, d])
        }
  assert.deepEqual(hits, [[1, 10, 11, 12]])
  const l = levels[2],
    move = (s, dir) => l.move(s, { i: 1, dir })
  const delayed = move(l.start, -1)
  assert.deepEqual(move(move(delayed, 0), 0), delayed)
})
test('Four odd rows and columns force a permutation, only one passes the diagonal checks', () => {
  const l = levels[3]
  const [rows, cols] = parity(l.start).map((flags) => ids(8).filter((i) => flags[i]))
  assert.equal(rows.length, 4)
  assert.equal(cols.length, 4)
  const candidates = permutations(cols).map((p) => p.map((c, i) => rows[i] * 8 + c))
  const patch = (indices) => indices.reduce(l.move, l.start)
  const winners = candidates.filter((p) => l.pass(patch(p)))
  assert.deepEqual(winners, [[3, 17, 29, 46]])
  const result = patch(winners[0])
  assert.equal(marked(result), 4)
  assert.equal(l.move(result, 32), result)
  assert.equal(unskew(result).slice(24, 28), tapes[3])
})
test('Only one of 384 reversible tape assemblies signs off', () => {
  const hits = []
  for (const perm of permutations([1, 2, 3, 4]))
    for (const mask of ids(16)) {
      const s = perm.map((v, i) => ((mask >> i) & 1 ? -v : v))
      if (levels[4].pass(s)) hits.push(s)
    }
  assert.deepEqual(hits, [[-3, 1, -4, -2]])
  assert.deepEqual(connect(hits[0]).read, ['010', '101'])
})
test('Resume, undo and damaged saves keep the board usable', () => {
  const saved = revise(emptyGame(), '0001')
  assert.deepEqual(restore(JSON.stringify(saved)), saved)
  assert.deepEqual(revise(saved, null), emptyGame())
  assert.deepEqual(restore('bad'), emptyGame())
  const recovered = restore(JSON.stringify({ ...saved, history: [['1110', null]], armed: true, current: 4 }))
  assert.deepEqual(recovered, emptyGame())
})
