import React from 'react'

const paths = {
  chip: 'M4 4H20V20H4Z M7 0V4M12 0V4M17 0V4M7 20V24M12 20V24M17 20V24M0 7H4M0 12H4M0 17H4M20 7H24M20 12H24M20 17H24M9 10V14M15 10V14',
  folder: 'M2 20V4H9V6H11V8H22V20Z',
  hint: 'M8 16V13H6V7H8V5H16V7H18V13H16V16H8ZM9 19H15M11 22H13 M12 0V2 M2 3H4V5 M20 5V3H22 M0 11H3 M21 11H24 M3 17H5 M19 17H21',
  full: 'M2 9V2H9M15 2H22V9M2 15V22H9M15 22H22V15',
  fit: 'M9 2V9H2M22 9H15V2M2 15H9V22M22 15H15V22',
  sound: 'M2 8H6L12 3V21L6 16H2ZM15 7H17V9H18V15H17V17H15M18 3H20V5H21V7H22V17H21V19H20V21H18',
  mute: 'M2 8H6L12 3V21L6 16H2ZM16 8L23 16M16 16L23 8',
  manual: 'M3 4H21V22H3ZM7 0V7M12 0V7M17 0V7M7 10H17M7 14H17M7 18H14',
  right: 'M8 4L16 12L8 20',
  left: 'M16 4L8 12L16 20',
  undo: 'M8 3L2 9L8 15M3 9H17V10H19V12H21V18H19V20H17V21H9',
  reset: 'M20 8V3M20 8H14M19 7L15 3H9L3 9V15L9 21H15L21 15V12',
  play: 'M5 2H8V4H11V6H14V8H17V10H20V14H17V16H14V18H11V20H8V22H5Z',
  x: 'M4 4L20 20M20 4L4 20',
  check: 'M2 12L9 19L22 5',
  lock: 'M4 10H20V22H4ZM8 10V4H10V2H14V4H16V10M12 14V18',
  power: 'M12 1V12M7 5L3 9V16L8 21H16L21 16V9L17 5',
  swap: 'M3 8H21L16 3M21 16H3L8 21',
  arrow: 'M2 12H22M14 4L22 12L14 20',
  up: 'M5 10L12 3L19 10M12 3V22',
  down: 'M5 14L12 21L19 14M12 21V2',
}
export function Icon({ name, className = '' }) {
  return (
    <svg viewBox="0 0 24 24" className={'icon ' + className} aria-hidden="true">
      <path
        d={paths[name]}
        stroke={name === 'play' ? 'none' : 'currentColor'}
        fill={name === 'play' ? 'currentColor' : 'none'}
        strokeWidth="2"
        strokeLinejoin="miter"
      />
    </svg>
  )
}

export function Chip({ mood = 'happy', onClick }) {
  const sleeping = mood === 'sleep'
  const face = (
    <>
      <span className="sprite core" />
      <span className="mark">IC-07</span>
      <svg className="expression" viewBox="0 0 42 18" aria-hidden="true" shapeRendering="crispEdges">
        <g fill="currentColor" className="eyes">
          {[4, 26].map((x) => (
            <g key={x} transform={'translate(' + x + ' 1)'}>
              {sleeping ? (
                <path d="M0 4H3V6H8V4H11V7H9V9H2V7H0Z" />
              ) : mood === 'think' ? (
                <path d="M3 0H8V9H3Z" />
              ) : (
                <path d="M0 8V4H2V2H4V0H7V2H9V4H11V8H8V6H6V4H5V6H3V8Z" />
              )}
            </g>
          ))}
        </g>
        <path
          fill="currentColor"
          d={sleeping ? 'M19 12H23V16H19Z' : 'M17 11H19V13H23V11H25V14H23V15H19V14H17Z'}
        />
        <path
          fill="#ff8d9c"
          d="M1 14L3 11H5L3 14ZM4 14L6 11H8L6 14ZM7 14L9 11H11L9 14ZM31 14L33 11H35L33 14ZM34 14L36 11H38L36 14ZM37 14L39 11H41L39 14Z"
        />
      </svg>
      {sleeping && <span className="zzz">z Z</span>}
    </>
  )
  return onClick ? (
    <button type="button" className="chip" onClick={onClick} aria-label="问问 7 号">
      {face}
    </button>
  ) : (
    <div className="chip">{face}</div>
  )
}

export function Readouts({ read, targets, labels = ['7 号', '橘子'] }) {
  return (
    <div className="readouts">
      {read.map((s, i) => (
        <div className={'readout ' + (s === targets[i] ? 'hit' : '')} key={i}>
          <span className={i ? 'gold' : 'mint'}>
            <Icon name={i ? 'down' : 'up'} />
            {labels[i]}
          </span>
          <b>{s.padEnd(targets[i].length, '·')}</b>
          <small>
            目标 <em>{targets[i]}</em>
          </small>
        </div>
      ))}
    </div>
  )
}
