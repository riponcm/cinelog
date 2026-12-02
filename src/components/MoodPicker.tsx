import { useEffect, useId, useRef, useState } from 'react'
import { LIMITS } from '../lib/validation'
import { ChevronDownIcon, CloseIcon } from './icons'
import { MOOD_PRESETS, moodStyle } from './moodStyles'

interface MoodPickerProps {
  /** id of the toggle button, so a <label htmlFor> names it. */
  id: string
  value: string[]
  onChange: (moods: string[]) => void
  /** Marks the control invalid and points at the error message. */
  errorId?: string
}

const neutralTag = 'border border-line-light bg-white/[0.03] text-ink-secondary'
const sameMood = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/**
 * Pick up to five mood tags: click to open a panel of suggested moods,
 * click a tag to toggle it, or type your own. Escape or clicking elsewhere
 * closes the panel without closing the surrounding dialog.
 */
export function MoodPicker({ id, value, onChange, errorId }: MoodPickerProps) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [notice, setNotice] = useState<string>()
  const root = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const customId = useId()

  const full = value.length >= LIMITS.moodMaxCount
  const chosen = (mood: string) => value.some((v) => sameMood(v, mood))

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [open])

  function toggle(mood: string) {
    setNotice(undefined)
    if (chosen(mood)) onChange(value.filter((v) => !sameMood(v, mood)))
    else if (!full) onChange([...value, mood])
  }

  function addCustom() {
    const text = draft.trim()
    if (!text) return
    // Typing a suggested mood selects the preset (keeps its spelling and colour).
    const mood = MOOD_PRESETS.find((p) => sameMood(p, text)) ?? text
    if (chosen(mood)) return setNotice('Already added.')
    if (full) return
    onChange([...value, mood])
    setDraft('')
    setNotice(undefined)
  }

  return (
    <div
      ref={root}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.preventDefault() // close only the panel, not the dialog
          setOpen(false)
        }
      }}
    >
      <div
        className={`flex min-h-[40px] flex-wrap items-center gap-1.5 rounded-sm border bg-field py-1.5 pr-2 pl-2 transition-all ${
          open ? 'border-[rgba(196,148,58,0.32)] shadow-[0_0_0_3px_rgba(196,148,58,0.06)]' : 'border-line-light'
        } ${errorId ? 'border-[rgba(184,88,112,0.55)]' : ''}`}
      >
        {value.map((mood) => (
          <span
            key={mood}
            style={moodStyle(mood)}
            className={`inline-flex items-center gap-1 rounded-full py-0.5 pr-1 pl-2.5 text-[0.72rem] font-bold ${moodStyle(mood) ? '' : neutralTag}`}
          >
            {mood}
            <button
              type="button"
              onClick={() => toggle(mood)}
              aria-label={`Remove ${mood}`}
              className="cursor-pointer rounded-full p-0.5 opacity-70 transition-all hover:bg-white/10 hover:opacity-100"
            >
              <CloseIcon size={11} />
            </button>
          </span>
        ))}
        <button
          id={id}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          aria-invalid={errorId ? true : undefined}
          aria-describedby={errorId}
          onClick={() => setOpen((o) => !o)}
          className="flex min-w-[90px] flex-1 cursor-pointer items-center gap-2 self-stretch px-1.5 text-left text-[0.84rem] text-ink-secondary outline-none"
        >
          {value.length === 0 && <span>Choose moods</span>}
          <span className="ml-auto font-mono text-[0.72rem]">{`${value.length} / ${LIMITS.moodMaxCount}`}</span>
          <ChevronDownIcon size={14} className={`shrink-0 transition-[rotate] ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {open && (
        <div
          id={panelId}
          role="group"
          aria-label="Mood options"
          className="absolute inset-x-0 top-full z-20 mt-1.5 animate-[fade-in-backdrop_0.15s_ease-out] rounded-sm border border-line-light bg-elevated p-3 shadow-[0_16px_40px_rgba(0,0,0,0.55)]"
        >
          <div className="flex flex-wrap gap-1.5">
            {MOOD_PRESETS.map((mood) => {
              const on = chosen(mood)
              return (
                <button
                  key={mood}
                  type="button"
                  aria-pressed={on}
                  disabled={full && !on}
                  onClick={() => toggle(mood)}
                  style={moodStyle(mood, { selected: on })}
                  className={`cursor-pointer rounded-full px-2.5 py-1 text-[0.72rem] font-bold transition-all hover:brightness-125 disabled:cursor-default disabled:opacity-30 disabled:hover:brightness-100 ${
                    on ? 'ring-2 ring-[rgba(228,231,242,0.7)] ring-offset-1 ring-offset-elevated' : ''
                  }`}
                >
                  {mood}
                </button>
              )
            })}
          </div>

          <div className="mt-3 border-t border-line-subtle pt-3">
            <label htmlFor={customId} className="mb-1.5 block text-[0.64rem] font-bold tracking-[0.13em] text-ink-soft uppercase">
              Add your own mood
            </label>
            <div className="flex gap-2">
              <input
                id={customId}
                type="text"
                value={draft}
                maxLength={LIMITS.moodMaxChars}
                disabled={full}
                placeholder={full ? `${LIMITS.moodMaxCount} moods chosen` : 'e.g. Nostalgic'}
                onChange={(e) => {
                  setDraft(e.target.value)
                  setNotice(undefined)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault() // add the mood; do not submit the form
                    addCustom()
                  }
                }}
                className="min-w-0 flex-1 rounded-sm border border-line-light bg-field px-3 py-[7px] text-[0.82rem] leading-[normal] text-ink outline-none placeholder:text-ink-secondary focus:border-[rgba(196,148,58,0.32)] disabled:opacity-40"
              />
              <button
                type="button"
                onClick={addCustom}
                disabled={full}
                className="cursor-pointer rounded-sm border border-line-medium px-3 text-[0.76rem] font-semibold text-ink-secondary transition-all hover:text-gold disabled:cursor-default disabled:opacity-40"
              >
                Add
              </button>
            </div>
            {notice && <p className="mt-1.5 text-[0.72rem] text-[#d87890]">{notice}</p>}
          </div>
        </div>
      )}
    </div>
  )
}
