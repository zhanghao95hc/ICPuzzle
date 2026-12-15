import React, { useState } from 'react'
import { Chip, Icon, Readouts } from './parts.jsx'
import {
  dataLine,
  letters,
  ids,
  sample,
  sampleTargets,
  bus,
  connected,
  busSources,
  drive,
  busTarget,
  levels,
  parity,
  marked,
  diagonal,
  connect,
  sleepTargets,
  tapeBits,
  names,
  probe,
} from './model.js'
import { devices, two } from './cases.js'

const inputs = [
  'M142 68H260L350 158H399',
  'M142 158H258L294 194H399',
  'M142 248H255L273 230H399',
  'M142 338H260L332 266H399',
]
const outputs = [
  'M615 158H684L712 130V103L747 68H860',
  'M615 194H718L754 158H860',
  'M615 230H730L748 248H860',
  'M615 266H688L760 338H860',
]
function Wire({ path, x, y, color, active }) {
  return (
    <g className={'wire ' + color}>
      <path d={path} stroke="currentColor" strokeWidth="3.4" />
      <circle cx={x} cy={y} r="7" stroke="currentColor" strokeWidth="3" />
      <circle cx={x} cy={y} r="3.5" fill="currentColor" />
      {active && <path className="pulse" d={path} stroke="white" strokeWidth="6" pathLength="100" />}
    </g>
  )
}

export function Lamps({ value, move, last, testing, talk }) {
  const bits = testing ? probe(value) : value
  return (
    <div className="lamps">
      <svg className="pcb large" viewBox="0 0 1016 414" fill="none" aria-hidden="true">
        <g stroke="#367965" strokeWidth="2" opacity=".76">
          <path d="M333 47H391L404 34H474M352 67H394L414 47H456M570 380H612L628 364H703M595 363L616 342H681M219 378H279L294 363H338" />
          {[
            [333, 47],
            [474, 34],
            [352, 67],
            [456, 47],
            [570, 380],
            [703, 364],
            [681, 342],
            [219, 378],
            [338, 363],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="4" />
          ))}
        </g>
        {inputs.map((path, i) => (
          <Wire
            key={last?.stamp + '-' + i}
            path={path}
            x={142}
            y={68 + 90 * i}
            color="mint"
            active={last?.i === i}
          />
        ))}
        {outputs.map((path, i) => (
          <Wire
            key={i}
            path={path}
            x={860}
            y={68 + 90 * i}
            color={+bits[i] ? 'gold' : 'dim'}
            active={testing}
          />
        ))}
      </svg>
      <svg
        className="pcb compact"
        viewBox="0 0 600 450"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        {ids(4).map((i) => {
          const y = 60 + 110 * i,
            pin = 181 + 30 * i
          return (
            <React.Fragment key={i}>
              <Wire
                path={'M106 ' + y + 'H136L184 ' + pin + 'H213'}
                x={106}
                y={y}
                color="mint"
                active={last?.i === i}
              />
              <Wire
                path={'M387 ' + pin + 'H416L464 ' + y + 'H487'}
                x={487}
                y={y}
                color={+bits[i] ? 'gold' : 'dim'}
                active={testing}
              />
            </React.Fragment>
          )
        })}
      </svg>
      <div className="keys">
        {[...letters].map((k, i) => (
          <button className="key" onClick={() => move(i)} key={k} aria-label={k} aria-keyshortcuts={k}>
            <span className="sprite keycap" />
            <span>{k}</span>
          </button>
        ))}
      </div>
      <Chip mood={bits === '0000' ? 'sleep' : last || testing ? 'think' : 'happy'} onClick={talk} />
      <div className="lights">
        {[...bits].map((b, i) => (
          <div className="light" key={i} aria-label={i + 1 + ' 号灯' + (+b ? '亮' : '暗')}>
            <span className={'sprite bulb ' + (+b ? 'lit' : 'off')} />
            {i + 1}
          </div>
        ))}
      </div>
      {testing && <span className="sampling">采样 {bits}</span>}
    </div>
  )
}

function ClockLine({ clock, edges, move }) {
  const width = clock.length * 60
  let y = 39,
    path = 'M0 39'
  for (const [i, b] of [...clock].entries()) {
    const next = +b ? 7 : 39
    if (y !== next) path += 'V' + next
    path += 'H' + (i + 1) * 60
    y = next
  }
  return (
    <div className="clockline">
      <svg viewBox={'-2 0 ' + (width + 4) + ' 46'} preserveAspectRatio="none" aria-hidden="true">
        <path d={path} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" strokeWidth="2" />
      </svg>
      {[...clock].map((b, i) => {
        const style = 'slot ' + (edges[i] === 1 ? 'fall' : edges[i] === 0 ? 'rise' : '')
        return move ? (
          <button
            key={i}
            className={style}
            aria-label={'时钟 ' + (i + 1)}
            aria-pressed={b === '1'}
            onClick={() => move(i)}
          >
            {b}
          </button>
        ) : (
          <span key={i} className={style}>
            {b}
          </span>
        )
      })}
    </div>
  )
}

export function Timing({ value, move }) {
  const { edges, read } = sample(dataLine, value)
  return (
    <div className="timing instrument">
      <div className="scopeRow tickrow">
        <label>拍号</label>
        {ids(12).map((i) => (
          <span key={i}>{two(i + 1)}</span>
        ))}
      </div>
      <div className="scopeRow dataRow">
        <label>数据</label>
        {[...dataLine].map((b, i) => (
          <b key={i} className={edges[i] === 0 ? 'rise' : edges[i] === 1 ? 'fall' : ''}>
            {b}
          </b>
        ))}
      </div>
      <div className="scopeRow clockRow">
        <label>时钟</label>
        <ClockLine clock={value} edges={edges} move={move} />
      </div>
      <div className="scopeRow edgeRow">
        <label>采样</label>
        {edges.map((e, i) => (
          <span key={i} className={e === 0 ? 'mint' : 'gold'}>
            {e != null ? <Icon name={e ? 'down' : 'up'} /> : <i />}
          </span>
        ))}
      </div>
      <Readouts read={read} targets={sampleTargets} />
      <p className="help">点击时钟格切换 0 / 1，起点为 0</p>
    </div>
  )
}

export function BusBoard({ value, move }) {
  const ports = connected(value)
  const signal = bus(ports)
  return (
    <div className="bus instrument">
      {ports.map((delay, i) => (
        <div className={'busRow ' + (delay === -1 ? 'silent' : '')} key={i}>
          <button
            className="device"
            aria-label={devices[i] + '电源'}
            aria-pressed={delay !== -1}
            onClick={() => move({ i, dir: 0 })}
          >
            <Icon name="power" />
            {devices[i]}
          </button>
          <button
            className="jog"
            aria-label={devices[i] + '左移'}
            disabled={delay === -1}
            onClick={() => move({ i, dir: -1 })}
          >
            <Icon name="left" />
          </button>
          <div className="digits">
            {[...drive(busSources[i], delay)].map((b, j) => (
              <span key={j} className={b === '0' ? 'pull' : ''}>
                {b === '0' ? '0' : '·'}
              </span>
            ))}
          </div>
          <button
            className="jog"
            aria-label={devices[i] + '右移'}
            disabled={delay === -1}
            onClick={() => move({ i, dir: 1 })}
          >
            <Icon name="right" />
          </button>
        </div>
      ))}
      <div className="busOut">
        {[signal, busTarget].map((s, i) => (
          <div key={i} className="busRow">
            <label>{i ? '录音' : '总线'}</label>
            <div className="digits">
              {[...s].map((b, j) => (
                <span className={!i && b !== busTarget[j] ? 'diff' : ''} key={j}>
                  {b}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="help">左右移相位 · 电源键可断开设备</p>
    </div>
  )
}

export function MemoryBoard({ value, move }) {
  const [focus, setFocus] = useState(null)
  const [rows, cols, diag] = parity(value)
  return (
    <div className="memory instrument">
      <div className="cells">
        <span />
        {cols.map((x, i) => (
          <label
            key={i}
            className={x ? 'bad' : ''}
            aria-label={'第 ' + (i + 1) + ' 列' + (x ? '奇数错误' : '偶数错误')}
          >
            {i + 1}
          </label>
        ))}
        {rows.map((x, r) => (
          <React.Fragment key={r}>
            <label
              className={x ? 'bad' : ''}
              aria-label={'第 ' + (r + 1) + ' 行' + (x ? '奇数错误' : '偶数错误')}
            >
              {r + 1}
            </label>
            {ids(8).map((c) => {
              const i = r * 8 + c
              return (
                <button
                  key={i}
                  aria-label={'第 ' + (r + 1) + ' 行第 ' + (c + 1) + ' 列'}
                  className={
                    (value[i] === '1' ? 'one ' : '') +
                    (focus === diagonal(i) ? 'focus ' : '') +
                    (value[i] !== levels[3].start[i] ? 'patched' : '')
                  }
                  aria-description={'当前值 ' + value[i] + '，斜线 ' + (diagonal(i) + 1)}
                  aria-pressed={value[i] !== levels[3].start[i]}
                  onClick={() => move(i)}
                >
                  {value[i]}
                </button>
              )
            })}
          </React.Fragment>
        ))}
      </div>
      <div className="checkPanel">
        <div className="diagTitle">
          斜线校验 <small>点击追踪</small>
        </div>
        <div className="diags">
          {diag.map((x, i) => (
            <button
              key={i}
              onClick={() => setFocus(focus === i ? null : i)}
              aria-pressed={focus === i}
              aria-description={x ? '奇数错误' : '偶数错误'}
              aria-label={'斜线 ' + (i + 1)}
              className={x ? 'bad' : ''}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <div className="legend">
          <b className="gold">奇数错位</b>
          <b className="mint">偶数错位</b>
        </div>
        <div className="budget">
          已翻转 <strong>{marked(value)} / 4</strong>
        </div>
      </div>
    </div>
  )
}

export function FinalBoard({ value, move }) {
  const [choice, choose] = useState(null)
  const pick = choice?.board === value ? choice.i : null
  const setPick = (i) => choose(i === null ? null : { i, board: value })
  const { edges, read, clock } = connect(value)
  const select = (i) => {
    if (pick === null) return setPick(i)
    if (pick !== i) move({ i: pick, j: i })
    setPick(null)
  }
  return (
    <div className="finalBoard instrument">
      {[0, 1].map((row) => (
        <div className="rack" key={row}>
          <label>{row ? '时钟' : '数据'}</label>
          {[2 * row, 2 * row + 1].map((i) => {
            const card = value[i],
              title = names[Math.abs(card) - 1]
            return (
              <div className={'tape ' + (pick === i ? 'picked' : '')} key={i}>
                <button
                  className="strip"
                  aria-label={title + '记录片'}
                  aria-pressed={pick === i}
                  onClick={() => select(i)}
                >
                  <small>
                    {title} <Icon name={card > 0 ? 'right' : 'left'} />
                  </small>
                  {[...tapeBits(card)].map((b, col) => {
                    const e = edges[(i % 2) * 4 + col]
                    return (
                      <b key={col} className={e === 0 ? 'rise' : e === 1 ? 'fall' : ''}>
                        {b}
                      </b>
                    )
                  })}
                </button>
                <button
                  className="reverse"
                  aria-label={'反转' + title}
                  onClick={() => {
                    setPick(null)
                    move({ i })
                  }}
                >
                  <Icon name="swap" />
                </button>
              </div>
            )
          })}
        </div>
      ))}
      <div className="reviewClock">
        <label>波形</label>
        <ClockLine clock={clock} edges={edges} />
      </div>
      <Readouts read={read} targets={sleepTargets} labels={['上升', '下降']} />
      <p className="help">
        {pick !== null
          ? '选中 ' + names[Math.abs(value[pick]) - 1] + ' · 点另一片交换位置'
          : '点两片交换位置 · 双箭头反转位序'}
      </p>
    </div>
  )
}
export const boards = [Lamps, Timing, BusBoard, MemoryBoard, FinalBoard]
