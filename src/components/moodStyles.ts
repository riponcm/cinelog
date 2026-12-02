import type { CSSProperties } from 'react'

/**
 * [r, g, b] tint and text colour for each known mood label.
 * Text colours are lightened from the original template so every tag reaches
 * at least 4.5:1 contrast on cards and on the mood picker panel (WCAG AA).
 */
const MOODS: Record<string, { rgb: string; text: string; strong?: boolean }> = {
  Inspiring: { rgb: '196,148,58', text: '#caa050' },
  Emotional: { rgb: '184,88,112', text: '#cd8899' },
  'Mind-Bending': { rgb: '120,96,184', text: '#a193d0' },
  Thrilling: { rgb: '200,96,64', text: '#d08e70' },
  Dark: { rgb: '80,88,120', text: '#8a97b1', strong: true },
  Classic: { rgb: '180,160,112', text: '#b9a77a' },
  'Feel-Good': { rgb: '60,160,144', text: '#59b3a5' },
  Epic: { rgb: '96,128,192', text: '#88a1cd' },
  Intense: { rgb: '192,64,64', text: '#d28181' },
  Crime: { rgb: '180,120,48', text: '#c29857' },
  Thriller: { rgb: '160,48,72', text: '#c1838d' },
  Drama: { rgb: '72,120,184', text: '#82a0ca' },
  Sport: { rgb: '48,176,96', text: '#57b973' },
}

/** The suggested moods offered in the mood picker, in display order. */
export const MOOD_PRESETS = Object.keys(MOODS)

/**
 * Colours for a mood tag; unknown moods get no colouring (as before).
 * `selected` gives a stronger tint, used for chosen tags in the mood picker.
 */
export function moodStyle(mood: string, { selected = false } = {}): CSSProperties | undefined {
  const m = MOODS[mood]
  if (!m) return undefined
  const tint = selected ? 0.22 : m.strong ? 0.14 : 0.12
  return {
    background: `rgba(${m.rgb},${tint})`,
    color: m.text,
    border: `1px solid rgba(${m.rgb},${selected ? 0.55 : m.strong ? 0.24 : 0.2})`,
  }
}
