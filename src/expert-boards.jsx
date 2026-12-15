import React, { useState } from 'react'
import { Icon } from './parts.jsx'
import {
  range,
  word,
  grayAxis,
  covers,
  hazards,
  paths,
  pathName,
  slacks,
  readWindow,
  residuals,
  columns,
  readsUsed,
  logs,
  faults,
  fifo,
  samples,
} from './expert.js'

const sign = (n) => (n > 0 ? '+' + n : String(n))
const result = (ok) => (ok ? 'mint' : 'gold')
function Step({ label, value, unit = '', atStart, atEnd, onStep }) {
  return (
    <div className="labStep">
      <label>{label}</label>
      <div>
        <button onClick={() => onStep(-1)} aria-label={label + '减少'} disabled={atStart}>
          <Icon name="left" />
        </button>
        <b>
          {value}
          {unit && <small> {unit}</small>}
        </b>
        <button onClick={() => onStep(1)} aria-label={label + '增加'} disabled={atEnd}>
          <Icon name="right" />
        </button>
      </div>
    </div>
  )
}
function Hazard({ value, move }) {
  const { patches, gaps, onSet, errors } = hazards(value)
  const [focus, setFocus] = useState(null)
  const mark = (v, to) => gaps.some((pair) => pair.includes(v) && pair.includes(to))
  return (
    <div className="lab hazLab">
      <div className="kMap">
        <small>AB / CD</small>
        {grayAxis.map((x) => (
          <label key={x}>{x}</label>
        ))}
        {grayAxis.map((row, r) => (
          <React.Fragment key={row}>
            <label>{row}</label>
            {grayAxis.map((col, c) => {
              const v = row + col,
                one = onSet.includes(v),
                error = errors.includes(v)
              const sides = [
                grayAxis[(r + 3) % 4] + col,
                row + grayAxis[(c + 1) % 4],
                grayAxis[(r + 1) % 4] + col,
                row + grayAxis[(c + 3) % 4],
              ]
              const selected = patches.some((t, j) => covers(t, v) && (focus === null || focus === j))
              return (
                <div
                  key={col}
                  className={
                    'kmCell' + (one ? ' active' : '') + (error ? ' error' : '') + (selected ? ' covered' : '')
                  }
                  aria-label={v + ' 原值 ' + Number(one)}
                >
                  {error ? '!' : Number(one)}
                  {sides.map((to, i) => mark(v, to) && <i key={i} className={'faultEdge side' + i} />)}
                </div>
              )
            })}
          </React.Fragment>
        ))}
      </div>
      <div className="patches">
        <div className="patchLine axes">
          <label>输入</label>
          {[...'ABCD'].map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
        {patches.map((term, i) => (
          <div className="patchLine" key={i}>
            <button
              className="pinFocus"
              aria-label={'只看补丁 ' + 'PQ'[i]}
              aria-pressed={focus === i}
              onClick={() => setFocus(focus === i ? null : i)}
            >
              {'PQ'[i]}
            </button>
            {[...term].map((v, j) => (
              <button
                key={j}
                className={'tapBit ' + (v === 'X' ? 'omit' : '')}
                aria-label={'补丁 ' + 'PQ'[i] + ' ' + 'ABCD'[j]}
                aria-description={'当前 ' + v}
                onClick={() => {
                  setFocus(null)
                  move(i * 4 + j)
                }}
              >
                {v}
              </button>
            ))}
          </div>
        ))}
        <div className="hazCount">
          <span className={result(!gaps.length)}>断口 {gaps.length}</span>
          <span className={result(!errors.length)}>误亮 {errors.length}</span>
        </div>
        <small className="labNote">
          {focus !== null ? '只看 ' + 'PQ'[focus] + ' 覆盖 · 再点恢复' : '橙线为断口 · X 表示不限'}
        </small>
      </div>
    </div>
  )
}

function Timing({ value, move }) {
  const rows = slacks(value)
  return (
    <div className="lab staLab">
      <div className="clocks">
        {[0, 1].map((i) => (
          <Step
            key={i}
            label={'时钟 ' + 'BC'[i]}
            value={value[i] * 10}
            unit="ps"
            atStart={value[i] === 0}
            atEnd={value[i] === 8}
            onStep={(delta) => move({ clk: i, delta })}
          />
        ))}
      </div>
      <div className="slackTable">
        <div className="slackRow axes">
          {['路径', '偏斜', '慢', '快', '建立', '保持', '延迟'].map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
        {rows.map(({ skew, buf, setup, hold }, i) => (
          <div key={i} className="slackRow">
            <label>{pathName(paths[i])}</label>
            <span>{sign(skew)}</span>
            <span>{paths[i][2] + buf * 18}</span>
            <span>{paths[i][3] + buf * 12}</span>
            {[setup, hold].map((v, j) => (
              <b className={result(v >= 0)} key={j}>
                {sign(v)}
              </b>
            ))}
            <button
              className="tapBit"
              aria-pressed={!!buf}
              aria-label={'延迟 ' + pathName(paths[i])}
              onClick={() => move({ path: i })}
            >
              {buf ? '撤下' : '+'}
            </button>
          </div>
        ))}
      </div>
      <small className="labNote">
        单位 ps · 时钟 A 固定 0 · 已用 {rows.filter((r) => r.buf).length} / 2 枚
      </small>
    </div>
  )
}

function Sense({ value, move }) {
  const { eq, wl, dac, total, rows } = readWindow(value)
  const pos = (n) => Math.max(0, Math.min(100, ((n + 24) * 100) / 48)) + '%'
  return (
    <div className="lab senseLab">
      <div className="senses">
        {['均衡', '字线', '微调'].map((label, i) => (
          <Step
            key={label}
            label={label}
            value={[eq, wl, sign(dac)][i]}
            unit={i === 2 ? 'mV' : 'ps'}
            atStart={value[i] === 0}
            atEnd={value[i] === [8, 14, 12][i]}
            onStep={(delta) => move({ i, delta })}
          />
        ))}
      </div>
      <div className="readStats">
        <span className={result(total <= 140)}>总时长 {total} / 140 ps</span>
        <span>残压 {residuals[value[0]]} mV</span>
      </div>
      <div className="eye">
        <div className="eyeRow axes">
          <label>列</label>
          <span>允许微调 / mV</span>
          <span>读 0 余量</span>
          <span>读 1 余量</span>
        </div>
        {rows.map(({ lo, hi, zero, one }, i) => (
          <div className="eyeRow" key={i}>
            <label>{'AB'[i]}</label>
            <div className="window">
              <div className="scopeBar">
                {lo <= hi && lo <= 24 && hi >= -24 && <i style={{ left: pos(lo), right: pos(-hi) }} />}
                <b style={{ left: pos(dac) }} />
              </div>
              <small>{lo > hi ? '无可用窗口' : sign(lo) + ' 至 ' + sign(hi)}</small>
            </div>
            {[zero, one].map((v, j) => (
              <b key={j} className={result(v >= 0)}>
                {sign(v)}
              </b>
            ))}
          </div>
        ))}
      </div>
      <small className="labNote">
        黄线为共用微调 · {columns.map(([, , offset], i) => 'AB'[i] + ' 失调 +' + offset).join(' / ')} mV
      </small>
    </div>
  )
}

function March({ value, move }) {
  const [probe, setProbe] = useState(null)
  const readings = logs(value)
  const report = probe === null ? null : readings[probe].code
  return (
    <div className="lab marchLab">
      <div className="marchGrid">
        <div className="marchPlan">
          <div className="marchLine axes">
            <span>轮</span>
            <span>方向</span>
            <span>前读</span>
            <span>写</span>
            <span>后读</span>
          </div>
          {range(4).map((i) => (
            <div className="marchLine" key={i}>
              <span>{i + 1}</span>
              <button
                className="tapBit"
                aria-label={'第 ' + (i + 1) + ' 轮方向'}
                aria-pressed={!!(value[0] & (1 << i))}
                onClick={() => move({ pass: i, op: 0 })}
              >
                {value[0] & (1 << i) ? '降 ↓' : '升 ↑'}
              </button>
              {[0, 1].map((j) => {
                const on = !!(value[1] & (1 << (i * 2 + j)))
                return (
                  <React.Fragment key={j}>
                    {j === 1 && <b>W{1 - (i % 2)}</b>}
                    <button
                      className="tapBit"
                      aria-label={'第 ' + (i + 1) + ' 轮' + (j ? '后读' : '前读')}
                      aria-pressed={on}
                      onClick={() => move({ pass: i, op: j + 1 })}
                    >
                      {on ? 'R' + (i % 2 ^ j) : '·'}
                    </button>
                  </React.Fragment>
                )
              })}
            </div>
          ))}
        </div>
        <div className="logger">
          <div className="logLine axes">
            <span>注入故障</span>
            <span>首错</span>
          </div>
          {readings.map(({ code, unique }, i) => (
            <button
              key={i}
              className="logLine"
              aria-pressed={i === probe}
              onClick={() => setProbe(i === probe ? null : i)}
            >
              <span>{faults[i].name}</span>
              <b className={result(unique)}>
                {code ? Number(code[0]) + 1 + (code[1] === '0' ? '前' : '后') + ' @' + code[2] : '漏检'}
              </b>
            </button>
          ))}
        </div>
      </div>
      <small className="labNote">
        {probe === null
          ? '读检查 ' + readsUsed(value) + ' / 4 · 点故障查看首错'
          : !report
            ? '该故障尚未读出'
            : '第 ' +
              (Number(report[0]) + 1) +
              ' 轮写' +
              (report[1] === '0' ? '前' : '后') +
              ' · 地址 ' +
              report[2] +
              ' · 期望 ' +
              (Number(report[0]) % 2 ^ Number(report[1])) +
              '，读到 ' +
              (1 ^ Number(report[0]) % 2 ^ Number(report[1]))}
      </small>
    </div>
  )
}

function Pointer({ value, move }) {
  const [n, setN] = useState(0)
  const { codes, jumps, count, mismatches, wrong } = fifo(value)
  return (
    <div className="lab fifoLab">
      <div className="encoder">
        <div className="encRow axes">
          {['异或', '8', '4', '2', '1', '判满'].map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
        {range(4).map((row) => (
          <div key={row} className="encRow">
            <label>G{3 - row}</label>
            {range(5).map((col) => {
              const on = !!(col === 4 ? value[4] & (8 >> row) : value[row] & (8 >> col))
              return (
                <button
                  key={col}
                  className="tapBit"
                  aria-label={'G' + (3 - row) + (col === 4 ? ' 反相' : ' 权值 ' + (8 >> col))}
                  aria-pressed={on}
                  onClick={() => move({ row, col })}
                >
                  {col === 4 ? on ? '反相' : '直通' : on ? <Icon name="check" /> : '·'}
                </button>
              )
            })}
          </div>
        ))}
      </div>
      <div className="fifoLog">
        <div className="probeRow axes">
          <span>探针</span>
          <span>实测</span>
          <span>留档</span>
        </div>
        {samples.map(([p, v]) => (
          <div className="probeRow" key={p}>
            <span>{p}</span>
            <b className={result(codes[p] === v)}>{word(codes[p])}</b>
            <span>{word(v)}</span>
          </div>
        ))}
        <div className="stats">
          <span className={result(count === 16)}>不同码 {count}/16</span>
          <span className={result(!jumps.length)}>单比特 {16 - jumps.length}/16</span>
        </div>
        <div className="stats">
          <span className={result(!mismatches.length)}>探针 {2 - mismatches.length}/2</span>
          <span className={result(!wrong)}>判满错误 {wrong}</span>
        </div>
        <div className="prober">
          <button aria-label="前一指针" onClick={() => setN((n + 15) % 16)}>
            <Icon name="left" />
          </button>
          <div className="traceRead">
            <span>
              {n}
              <b>{word(codes[n])}</b>
            </span>
            <span>
              +1<b className={result(!jumps.includes(n))}>{word(codes[(n + 1) % 16])}</b>
            </span>
            <span>
              +8<b>{word(codes[n ^ 8])}</b>
            </span>
          </div>
          <button aria-label="后一指针" onClick={() => setN((n + 1) % 16)}>
            <Icon name="right" />
          </button>
        </div>
      </div>
    </div>
  )
}
export const expertBoards = [Hazard, Timing, Sense, March, Pointer]
