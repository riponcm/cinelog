import type { CSSProperties } from 'react'

/** [r, g, b] tint and text colour for each known mood label. */
const MOODS: Record<string, { rgb: string; text: string; strong?: boolean }> = {
  Inspiring: { rgb: '196,148,58', text: '#c4943a' },
  Emotional: { rgb: '184,88,112', text: '#b85870' },
  'Mind-Bending': { rgb: '120,96,184', text: '#9080c8' },
  Thrilling: { rgb: '200,96,64', text: '#c06840' },
  Dark: { rgb: '80,88,120', text: '#7080a0', strong: true },
  Classic: { rgb: '180,160,112', text: '#b4a070' },
  'Feel-Good': { rgb: '60,160,144', text: '#40a898' },
  Epic: { rgb: '96,128,192', text: '#6888c0' },
  Intense: { rgb: '192,64,64', text: '#c05050' },
  Crime: { rgb: '180,120,48', text: '#b48030' },
  Thriller: { rgb: '160,48,72', text: '#a04050' },
  Drama: { rgb: '72,120,184', text: '#5880b8' },
  Sport: { rgb: '48,176,96', text: '#40b060' },
}

/** Colours for a mood tag; unknown moods get no colouring (as before). */
export function moodStyle(mood: string): CSSProperties | undefined {
  const m = MOODS[mood]
  if (!m) return undefined
  return {
    background: `rgba(${m.rgb},${m.strong ? 0.14 : 0.12})`,
    color: m.text,
    border: `1px solid rgba(${m.rgb},${m.strong ? 0.24 : 0.2})`,
  }
}
