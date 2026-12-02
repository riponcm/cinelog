import { useState } from 'react'
import type { Movie } from '../types/movie'
import { ChevronDownIcon } from './icons'
import { MovieCard } from './MovieCard'

/** Films shown before "Show more". */
const VISIBLE_LIMIT = 4

const films = (n: number) => `${n} film${n > 1 ? 's' : ''}`

export function YearGroup({ year, movies, onEdit }: { year: string; movies: Movie[]; onEdit: (movie: Movie) => void }) {
  const [expanded, setExpanded] = useState(false)
  const visible = movies.slice(0, VISIBLE_LIMIT)
  const extra = movies.slice(VISIBLE_LIMIT)

  return (
    <div className="mb-13 animate-fade-up-group">
      <div className="mb-6 flex items-center gap-4 border-b border-line-subtle pb-3.5">
        <span className="shrink-0 bg-gradient-hero bg-clip-text font-display text-[2.1rem] leading-none font-black text-transparent italic max-phone:text-[1.8rem]">
          {year}
        </span>
        <div className="h-px flex-1 bg-[linear-gradient(to_right,var(--color-line-light),transparent)]" />
        <span className="rounded-full border border-line-subtle bg-card px-3 py-[3px] text-[0.7rem] font-semibold tracking-[0.04em] text-ink-muted">
          {films(movies.length)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3.5 max-tablet:grid-cols-1">
        {visible.map((m, i) => (
          <MovieCard key={m.id} movie={m} index={i} onEdit={() => onEdit(m)} />
        ))}
        {extra.map((m, i) => (
          <MovieCard key={m.id} movie={m} index={i} hidden={!expanded} revealed={expanded} onEdit={() => onEdit(m)} />
        ))}
      </div>

      {extra.length > 0 && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[rgba(196,148,58,0.2)] bg-[rgba(196,148,58,0.04)] px-6 py-[11px] font-body leading-[normal] text-[0.8rem] font-semibold tracking-[0.04em] text-ink-muted transition-all hover:border-[rgba(196,148,58,0.35)] hover:bg-[rgba(196,148,58,0.08)] hover:text-gold"
        >
          <ChevronDownIcon className={`shrink-0 transition-[rotate] ${expanded ? 'rotate-180' : ''}`} />
          <span>{expanded ? 'Show less' : `Show ${films(extra.length).replace(/^(\d+)/, '$1 more')}`}</span>
        </button>
      )}
    </div>
  )
}
