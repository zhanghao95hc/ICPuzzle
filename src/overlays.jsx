import React, { useEffect, useRef, useState } from 'react'
import { Chip, Icon } from './parts.jsx'
import { records, two } from './cases.js'
import { names, tapes, probe, unskew, split, progress, unlocked } from './model.js'

function Picture({ value }) {
  return (
    <div className="photo" aria-label="修好的像素照片">
      {[...unskew(value)].map((x, i) => (
        <i key={i} className={x === '1' ? 'ink' : ''} />
      ))}
    </div>
  )
}

export function Armed({ back }) {
  return (
    <div className="armed">
      <Chip mood="sleep" />
      <h2>休眠已就绪</h2>
      <p>四盏灯都灭了。可屋里还有一点绿光。</p>
      <p className="mint">7 号小声说「最后这盏，你来吧。」</p>
      <button className="textlink" onClick={back}>
        <Icon name="left" /> 返回接线台
      </button>
    </div>
  )
}

export function Layer({ kind, game, value, close, show, go, reveal, resetAll, canSave }) {
  const dialog = useRef()
  const [expert, setExpert] = useState(game.current >= split)
  const n = game.current,
    page = records[n],
    count = game.hints[n]
  useEffect(() => {
    const el = dialog.current
    el.showModal()
    return () => el.close()
  }, [])
  const heading = {
    manual: '值班手册',
    hints: '提示',
    archive: '夜班档案',
    reset: '重新值班',
    probe: '这一拍发生了什么？',
    win: page.stamp,
    end: '交班完成',
    ticket: '早餐领取凭证',
  }
  return (
    <dialog
      ref={dialog}
      className={'layer ' + kind}
      aria-label={heading[kind]}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div className="sheet">
        <div className="sheetHead">
          <h2>
            {kind !== 'end' && (
              <Icon
                name={
                  {
                    manual: 'manual',
                    archive: 'folder',
                    hints: 'hint',
                    win: 'check',
                    reset: 'reset',
                    probe: 'chip',
                    ticket: 'chip',
                  }[kind]
                }
              />
            )}
            {heading[kind]}
          </h2>
          <button className="close" onClick={close} aria-label="关闭">
            <Icon name="x" />
          </button>
        </div>
        {kind === 'manual' && (
          <>
            <p className="note">{page.note}</p>
            <ol>
              {page.rules.map((rule, i) => (
                <li key={i}>{rule}</li>
              ))}
            </ol>
            <button className="primary" onClick={close}>
              回到电路 <Icon name="arrow" />
            </button>
          </>
        )}
        {kind === 'probe' && (
          <>
            <div className="meter">
              <span>
                面板 <b>{value}</b>
              </span>
              <Icon name="arrow" />
              <span>
                采样 <b>{probe(value)}</b>
              </span>
            </div>
            <p>检测器先打一拍时钟，才检查有没有亮灯。最左边补进一个 0，其余各位向右移一格。</p>
            <p className="note">实际面板保持不变。7 号翻了个身，嫌灯太亮。</p>
            <button className="primary" onClick={close}>
              继续调试 <Icon name="arrow" />
            </button>
          </>
        )}
        {kind === 'hints' && (
          <>
            <p className="kicker">
              {two(n + 1)} / {page.title}
            </p>
            {count === 0 && <p>每关有三条提示。前两条帮你找规律，最后一条会给出具体操作。</p>}
            {page.hints.slice(0, count).map((h, i) => (
              <p className="clue" key={i}>
                <strong>{two(i + 1)}</strong>
                {h}
              </p>
            ))}
            <div className="actions">
              <button onClick={close}>返回</button>
              {count < 3 && (
                <button className="primary" onClick={reveal}>
                  {['查看第一条', '再给点线索', '显示解法'][count]}
                  <Icon name="right" />
                </button>
              )}
            </div>
          </>
        )}
        {kind === 'archive' && (
          <>
            <div className="chapters">
              <button aria-pressed={!expert} onClick={() => setExpert(false)}>
                夜班篇{' '}
                <small>
                  {game.cleared} / {split}
                </small>
              </button>
              <button aria-pressed={expert} onClick={() => setExpert(true)}>
                进阶篇{' '}
                <small>
                  {game.advanced} / {records.length - split}
                </small>
              </button>
            </div>
            <div className="catalog">
              {records.map(
                (r, i) =>
                  i >= split === expert && (
                    <button
                      key={i}
                      disabled={!unlocked(game, i)}
                      aria-current={i === n}
                      onClick={() => go(i)}
                    >
                      <b>{two(i + 1)}</b>
                      <span>{unlocked(game, i) || expert ? r.title : '尚未解锁'}</span>
                      {expert ? (
                        <em>{r.topic.split(' · ')[0]}</em>
                      ) : game.cleared > i && i < 4 ? (
                        <em>
                          {names[i]} {tapes[i]}
                        </em>
                      ) : i === n ? (
                        <em>当前</em>
                      ) : null}
                      <Icon name={!unlocked(game, i) ? 'lock' : i < progress(game, i) ? 'check' : 'right'} />
                    </button>
                  ),
              )}
            </div>
            <div className="archiveFoot">
              <span>{canSave ? '本机自动存档' : '仅本次有效，浏览器禁用了存储'}</span>
              {!expert && game.cleared === split && (
                <button className="textlink" onClick={() => show('end')}>
                  回看结局
                </button>
              )}
              {expert && game.advanced === records.length - split && (
                <button className="textlink" onClick={() => show('ticket')}>
                  回看餐券
                </button>
              )}
              <button className="textlink" onClick={() => show('reset')}>
                重新值班
              </button>
            </div>
          </>
        )}
        {kind === 'reset' && (
          <>
            <p>这会清除夜班篇和进阶篇全部十关的进度、接线和已查看的提示，回到第一关。</p>
            <div className="actions">
              <button onClick={() => show('archive')}>取消</button>
              <button className="primary" onClick={resetAll}>
                确认清除
              </button>
            </div>
          </>
        )}
        {kind === 'win' && (
          <>
            <div className="report">
              {n === 3 ? <Picture value={value} /> : <Chip mood={n === 0 ? 'sleep' : 'happy'} />}
              <div>
                <p>{page.insight}</p>
                <p className="mint">{page.quip}</p>
              </div>
            </div>
            <div className="receipt">
              <Icon name="folder" />
              {page.receipt}
              <b>{page.result ?? tapes[n]}</b>
            </div>
            <div className="actions">
              <button onClick={close}>回看电路</button>
              {n === records.length - 1 ? (
                <button className="primary" onClick={() => show('ticket')}>
                  领取早餐 <Icon name="check" />
                </button>
              ) : (
                <button className="primary" onClick={() => go(n + 1)}>
                  下一关 <Icon name="arrow" />
                </button>
              )}
            </div>
          </>
        )}
        {kind === 'ticket' && (
          <>
            <div className="ending">
              <Chip mood="happy" />
              <div>
                <p className="gold">猫员 001　·　代办人 橘子</p>
                <p>品种　会在键盘上睡着的大型猫</p>
                <p className="message">
                  小鱼干一份，给橘子。
                  <br />
                  热豆浆和葱油饼，给你。
                </p>
                <p>备注　「饼切两半。我闻闻就好。」</p>
              </div>
            </div>
            <div className="actions">
              <button onClick={() => show('archive')}>
                <Icon name="folder" />
                档案
              </button>
              <button className="primary" onClick={close}>
                一起吃
              </button>
            </div>
          </>
        )}
        {kind === 'end' && (
          <>
            <div className="ending">
              <Chip mood="sleep" />
              <div>
                <p className="gold">休眠对象　工号 001 · 你</p>
                <p>凌晨三点，橘子提交了故障单。</p>
                <p className="message">
                  「我的人类一直亮着，关不掉。
                  <br />
                  　以前趴上键盘就行。
                  <br />
                  　他昨天又买了一把。」
                </p>
                <p>处理记录　已引导人类自行关机。</p>
              </div>
            </div>
            <div className="signoff">晚安。明天的第一班，橘子替你值。</div>
            <div className="actions">
              <button onClick={() => show('archive')}>
                <Icon name="folder" /> 档案
              </button>
              <button className="primary" onClick={close}>
                收工
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}
