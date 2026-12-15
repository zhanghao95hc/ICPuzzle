import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { SAVE, levels, letters, emptyGame, restore, revise, split, unlocked, complete } from './model.js'
import { records, two, feedback, devices } from './cases.js'
import { sound } from './audio.js'
import { boards } from './boards.jsx'
import { expertBoards } from './expert-boards.jsx'
import { Icon } from './parts.jsx'
import { Armed, Layer } from './overlays.jsx'
import './style.css'
import './expert.css'

const allBoards = [...boards, ...expertBoards]

function loadGame() {
  try {
    return restore(localStorage.getItem(SAVE))
  } catch {
    return emptyGame()
  }
}

function Header({ show, mute, toggleMute, fullscreen, toggleFull, off }) {
  return (
    <header>
      <div className="brand">
        <Icon name="chip" />
        <span>硅基夜班</span>
        <small>SILICON NIGHT SHIFT</small>
      </div>
      <nav aria-label="游戏菜单">
        <button onClick={() => show('archive')} aria-label="档案">
          <Icon name="folder" />
          <span>档案</span>
        </button>
        {!off && (
          <button onClick={() => show('hints')} aria-label="提示">
            <Icon name="hint" />
            <span>提示</span>
          </button>
        )}
        <i />
        <button
          aria-label={mute ? '开启声音' : '静音'}
          title={mute ? '开启声音' : '静音'}
          onClick={toggleMute}
        >
          <Icon name={mute ? 'mute' : 'sound'} />
        </button>
        {document.fullscreenEnabled && (
          <button
            aria-label={fullscreen ? '退出全屏' : '全屏'}
            title={fullscreen ? '退出全屏' : '全屏'}
            onClick={toggleFull}
          >
            <Icon name={fullscreen ? 'fit' : 'full'} />
          </button>
        )}
      </nav>
    </header>
  )
}

function App() {
  const [game, setGame] = useState(loadGame)
  const [canSave, setCanSave] = useState(true)
  const [layer, setLayer] = useState(null)
  const [status, setStatus] = useState('')
  const [last, setLast] = useState(null)
  const [testing, setTesting] = useState(false)
  const [fullscreen, setFull] = useState(!!document.fullscreenElement)
  const [dark, setDark] = useState(false)
  const [purr, setPurr] = useState(0)
  const pending = useRef(null)
  const talkIndex = useRef(0)
  const { current: n, mute, armed, off } = game
  const h = game.history[n],
    value = h.at(-1)
  const level = levels[n],
    page = records[n],
    Board = allBoards[n]
  const advanced = n >= split
  const resume = Math.min(split + game.advanced, levels.length - 1)
  const play = (cue) => sound(cue, mute)

  useEffect(() => {
    try {
      localStorage.setItem(SAVE, JSON.stringify(game))
    } catch {
      setCanSave(false)
    }
  }, [game])
  useEffect(() => {
    const changed = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', changed)
    return () => {
      document.removeEventListener('fullscreenchange', changed)
      clearTimeout(pending.current)
    }
  }, [])

  function open(kind) {
    if (testing || dark) return
    setLayer(kind)
    play(kind === 'hints' ? 'hint' : 'click')
  }
  function go(i) {
    if (!unlocked(game, i)) return
    play('key')
    setLayer(null)
    setGame({ ...game, current: i, armed: false, off: false })
    setLast(null)
    setStatus('')
  }
  function move(action) {
    if (testing || armed) return
    const next = level.move(value, action)
    if (next === value) {
      if (n === 3) setStatus('已翻 4 格 · 先取消一格')
      if (level.blocked) setStatus(level.blocked)
      return
    }
    play('key')
    setGame(revise(game, next))
    if (advanced) setStatus(level.status(next, action))
    else if (n === 0) {
      setLast({ i: action, stamp: performance.now() })
      setStatus(letters[action] + ' · 翻转 ' + (action + 1) + ' 和 ' + (((action + 1) % 4) + 1) + ' 号灯')
    } else if (n === 1) setStatus('时钟 ' + two(action + 1) + ' → ' + next[action])
    else if (n === 2)
      setStatus(devices[action.i] + (next[action.i] >= 12 ? ' · 已断开' : ' · 相位 +' + next[action.i]))
    else if (n === 3)
      setStatus('第 ' + (Math.floor(action / 8) + 1) + ' 行 ' + ((action % 8) + 1) + ' 列 → ' + next[action])
    else setStatus(action.j === undefined ? '已反转位序' : '已交换记录片')
  }
  function undo() {
    if (h.length < 2 || testing) return
    play('undo')
    setGame(revise(game, null))
    setLast(null)
    setStatus('已撤销')
  }
  function reset() {
    if (testing) return
    play('reset')
    setGame(revise(game, level.start))
    setLast(null)
    setStatus('已复位 · 可撤销')
  }
  function test() {
    if (testing || armed) return
    const ok = level.pass(value)
    setTesting(true)
    setStatus(n === 0 ? '检测脉冲 · 移一拍' : '正在采样…')
    play('scan')
    pending.current = setTimeout(
      () => {
        setTesting(false)
        play(ok ? 'win' : 'fail')
        if (!ok) {
          setStatus(advanced ? level.fail(value) : feedback(n, value))
          if (!n) setLayer('probe')
        } else if (n === 4) {
          setStatus('')
          setGame((g) => ({ ...g, armed: true }))
        } else {
          setGame((g) => complete(g, n))
          setStatus('检测通过')
          setLayer('win')
        }
      },
      n === 0 ? 900 : 520,
    )
  }
  function power() {
    if (!armed || dark) return
    setDark(true)
    play('sleep')
    setGame((g) => ({ ...g, cleared: 5, armed: false, off: true }))
    pending.current = setTimeout(() => {
      setDark(false)
      setStatus('已交班 · 晚安')
      setLayer('end')
    }, 920)
  }
  function askChip() {
    if (testing) return
    play('meow')
    setStatus(
      ['「别忘了检测那一拍。」', '「一、三、一、三……」', '「嘘，别吵醒橘子。」'][talkIndex.current++ % 3],
    )
  }
  useEffect(() => {
    function down(e) {
      if (layer || testing || dark || off || e.altKey || e.isComposing || e.repeat) return
      const key = e.key.toLowerCase()
      if (armed) {
        if (key === 'escape') go(n)
      } else if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault()
        undo()
      } else if (!e.ctrlKey && !e.metaKey) {
        if (n === 0 && /^[abcd]$/.test(key)) move(letters.indexOf(key.toUpperCase()))
        else if (key === 'h') open('hints')
        else if (key === 'm') open('manual')
        else if (key === 'r') reset()
        else if (key === 'enter' && e.target === document.body) test()
      }
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  })
  return (
    <div className={'desk' + (armed ? ' ready' : '') + (dark ? ' dark' : '') + (off ? ' offDuty' : '')}>
      <div className="room" aria-hidden="true" />
      <div inert={testing || dark}>
        <Header
          show={open}
          off={off}
          mute={mute}
          fullscreen={fullscreen}
          toggleMute={() => {
            sound('click', !mute)
            setGame({ ...game, mute: !mute })
          }}
          toggleFull={() => {
            play('click')
            ;(fullscreen ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(
              () => setStatus('此窗口不支持全屏'),
            )
          }}
        />
      </div>
      <main className="glass">
        {off ? (
          <div className="rested">
            <Icon name="chip" />
            <h1>晚安，工号 001。</h1>
            <button className="textlink" onClick={() => go(resume)}>
              进阶篇 · 早餐机 <Icon name="right" />
            </button>
            <button className="textlink" onClick={() => open('archive')}>
              <Icon name="folder" /> 查看档案
            </button>
          </div>
        ) : armed ? (
          <Armed back={() => go(n)} />
        ) : (
          <>
            <div className="intro">
              <div className="counter">
                {two(n + 1)} / {two(levels.length)}
                {advanced ? (
                  <span className="topic">{page.topic}</span>
                ) : (
                  <button className="quick" disabled={testing} onClick={() => go(resume)}>
                    进阶篇 <Icon name="right" />
                  </button>
                )}
              </div>
              <button className="manualBtn" onClick={() => open('manual')} disabled={testing}>
                <Icon name="manual" />
                值班手册
                <Icon name="right" />
              </button>
              <h1>{page.title}</h1>
              <p>
                {page.goal.split('，').map((fragment, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && (
                      <>
                        ，<br className="compact" />
                      </>
                    )}
                    {fragment}
                  </React.Fragment>
                ))}
              </p>
            </div>
            <div className={'board board' + n + (testing ? ' testing' : '')} inert={testing || dark}>
              <Board key={n} value={value} move={move} last={last} testing={testing} talk={askChip} />
            </div>
            <footer>
              <div className="terminal" role="status">
                <Icon name="right" />
                <span>
                  {status || '等待输入'}
                  <i />
                </span>
              </div>
              <div className="tools">
                <button onClick={undo} disabled={h.length < 2 || testing}>
                  <Icon name="undo" />
                  撤销
                </button>
                <button onClick={reset} disabled={testing}>
                  <Icon name="reset" />
                  复位
                </button>
                <button className="primary" onClick={test} disabled={testing}>
                  <Icon name="play" />
                  {testing ? '检测中' : '运行检测'}
                </button>
              </div>
            </footer>
          </>
        )}
      </main>
      <button
        className="cat"
        aria-label="摸摸橘子"
        disabled={testing || dark}
        onClick={() => {
          play('meow')
          setPurr((p) => p + 1)
        }}
      >
        {purr > 0 && <span key={purr}>{off ? '呼噜…' : purr % 3 === 0 ? '别加班啦' : '喵…'}</span>}
      </button>
      {off && (
        <button className="power asleep" aria-label="唤醒值班台" onClick={() => go(n)} disabled={dark} />
      )}
      {armed && <button className="power" title="关闭电源" aria-label="关闭电源" onClick={power} />}
      {layer && (
        <Layer
          kind={layer}
          game={game}
          value={value}
          close={() => open(null)}
          show={open}
          go={go}
          canSave={canSave}
          reveal={() => {
            const hints = game.hints.slice()
            hints[n] = Math.min(3, hints[n] + 1)
            play('hint')
            setGame({ ...game, hints })
          }}
          resetAll={() => {
            setGame({ ...emptyGame(), mute })
            setLayer(null)
            setLast(null)
            setStatus('')
            play('reset')
          }}
        />
      )}
    </div>
  )
}

createRoot(document.getElementById('root')).render(<App />)
