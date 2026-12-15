// Small gated oscillator voices. No network requests or autoplay.
let context
const cues = {
  key: [440, 660],
  undo: [390, 294],
  reset: [523, 392, 330],
  hint: [660, 880],
  fail: [220, 196],
  scan: [494, 659, 740],
  win: [523, 659, 784, 1047],
  sleep: [784, 659, 523, 392, 262],
  meow: [520, 640, 780, 652, 600],
  click: [587],
}
export function sound(name, muted) {
  if (muted) return
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') context.resume().catch(() => {})
    const dt = name === 'sleep' ? 0.19 : name === 'win' ? 0.09 : 0.047
    for (const [i, f] of cues[name].entries()) {
      const t = context.currentTime + i * dt
      const osc = context.createOscillator(),
        vol = context.createGain()
      osc.type = name === 'sleep' || name === 'meow' ? 'triangle' : 'square'
      osc.frequency.value = f
      vol.gain.setValueAtTime(0, t)
      vol.gain.linearRampToValueAtTime(0.038, t + 0.004)
      vol.gain.exponentialRampToValueAtTime(0.0001, t + dt * 2)
      osc.connect(vol).connect(context.destination)
      osc.start(t)
      osc.stop(t + dt * 2 + 0.01)
    }
  } catch {
    /* Sound is optional on restricted browsers. */
  }
}
