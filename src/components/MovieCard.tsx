import type { CSSProperties } from 'react'
import { formatDate, formatWatchedWith, splitList, watchLocationLabel } from '../lib/format'
import { placeholderPoster } from '../lib/placeholder'
import type { Movie } from '../types/movie'
import { CalendarIcon, CinemaIcon, HomeIcon, RewatchIcon, StarIcon, UserIcon, UsersIcon } from './icons'
import { moodStyle } from './moodStyles'
import { PosterImage } from './PosterImage'

/**
 * Facts about the film (from IMDb) are square, outlined and grey; the visitor's
 * own moods are round, coloured pills — so the two never look alike.
 */
export const dataChip =
  'inline-flex items-center rounded-[3px] border border-line-medium px-[7px] py-[2px] text-[0.6rem] font-semibold tracking-[0.08em] text-ink-secondary uppercase'
export const moodPill = 'inline-flex items-center rounded-full px-2 py-0.5 text-[0.65rem] font-bold tracking-[0.02em]'
const rating = 'min-w-[52px] rounded-[5px] border px-[9px] py-[3px] text-center font-mono text-[0.72rem] leading-[1.4] font-bold'
const metaItem = 'inline-flex items-center gap-1 text-[0.7rem] text-ink-muted transition-all group-hover:text-ink-secondary'

interface MovieCardProps {
  movie: Movie
  /** Position in its year group, used to stagger the entrance animation. */
  index: number
  /** Collapsed behind "Show more". */
  hidden?: boolean
  /** Just revealed by "Show more" — `index` is its position among revealed cards. */
  revealed?: boolean
  /** Open the editor for this film. */
  onEdit: () => void
}

export function MovieCard({ movie: m, index, hidden = false, revealed = false, onEdit }: MovieCardProps) {
  const genres = splitList(m.genre).slice(0, 3)
  const country = splitList(m.country)[0]
  const language = splitList(m.language)[0]
  const runtime = splitList(m.runtime)[0]
  const watchDate = formatDate(m.watch_date)
  const watchedWith = formatWatchedWith(m.watched_with)
  const details = [...genres, country, language, runtime].filter(Boolean)

  const style: CSSProperties = hidden
    ? { display: 'none' }
    : { animationDelay: `${index * (revealed ? 0.06 : 0.05)}s` }

  return (
    <article
      style={style}
      className={`group relative grid grid-cols-[110px_1fr] overflow-hidden rounded-lg border border-line-subtle bg-card text-inherit no-underline transition-all duration-350 ${
        revealed ? 'animate-fade-up-reveal' : 'animate-fade-up-card'
      } before:absolute before:inset-y-0 before:left-0 before:z-1 before:w-[3px] before:rounded-l-[3px] before:bg-gradient-hero before:opacity-0 before:transition-all before:duration-350 before:content-[''] hover:-translate-y-[3px] hover:border-[rgba(196,148,58,0.18)] hover:bg-card-hover hover:shadow-[0_12px_48px_rgba(0,0,0,0.55),0_0_0_1px_rgba(196,148,58,0.1)] hover:before:opacity-100 has-[:focus-visible]:border-[rgba(196,148,58,0.5)] max-phone:grid-cols-[90px_1fr]`}
    >
      <div className="relative shrink-0 overflow-hidden bg-elevated">
        <PosterImage
          src={m.poster}
          fallback={placeholderPoster(110, 165, 'No Poster', '0f1222', '4e5570')}
          errorFallback={placeholderPoster(110, 165, 'N/A', '0f1222', '4e5570')}
          alt={m.name}
          className="block h-full min-h-[155px] w-full object-cover brightness-92 saturate-85 transition-all duration-350 group-hover:scale-106 group-hover:brightness-100 group-hover:saturate-100 max-phone:min-h-[130px]"
        />
      </div>

      <div className="flex min-w-0 flex-col gap-2.5 px-[18px] py-4 max-phone:gap-2 max-phone:px-3.5 max-phone:py-3">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 flex-1 font-display text-[1.05rem] leading-[1.25] font-extrabold tracking-[-0.01em] text-ink transition-all group-hover:text-gold-light max-phone:text-[0.92rem]">
            {/* The title button covers the whole card, so clicking anywhere opens the editor. */}
            <button
              type="button"
              onClick={onEdit}
              className="cursor-pointer text-left outline-none after:absolute after:inset-0 after:z-2 after:content-['']"
            >
              {m.name}
            </button>
          </h3>
          <div className="flex shrink-0 flex-col gap-[5px]">
            <span
              className={`${rating} inline-flex items-center justify-center gap-1 border-[rgba(196,148,58,0.2)] bg-[rgba(196,148,58,0.1)] text-gold`}
              title="IMDb rating"
            >
              <StarIcon size={10} />
              {m.imdb_rating}
            </span>
            <span className={`${rating} border-[rgba(184,88,112,0.2)] bg-[rgba(184,88,112,0.1)] text-rose`}>
              Me {m.personal_rating}
            </span>
          </div>
        </div>

        {details.length > 0 && (
          <ul aria-label="Film details" className="flex flex-wrap gap-1">
            {details.map((d) => (
              <li key={d} className={dataChip}>
                {d}
              </li>
            ))}
          </ul>
        )}

        {m.mood_labels.length > 0 && (
          <ul aria-label="Your moods" className="flex flex-wrap gap-1">
            {m.mood_labels.map((mood) => (
              <li
                key={mood}
                style={moodStyle(mood)}
                className={`${moodPill} ${moodStyle(mood) ? '' : 'border border-line-light bg-white/[0.03] text-ink-secondary'}`}
              >
                {mood}
              </li>
            ))}
          </ul>
        )}

        {(watchDate || watchedWith || m.rewatch_count > 0) && (
          <div className="flex flex-wrap items-center gap-2 border-t border-line-subtle pt-2">
            {watchDate && (
              <span className={metaItem}>
                <CalendarIcon /> {watchDate}
              </span>
            )}
            {m.rewatch_count > 0 && (
              <span className={metaItem}>
                <RewatchIcon /> {m.rewatch_count}x
              </span>
            )}
            {watchedWith && (
              <span className={metaItem}>
                {watchedWith === 'Alone' ? <UserIcon /> : <UsersIcon />} {watchedWith}
              </span>
            )}
            <span className={metaItem}>
              {m.watch_location === 1 ? <CinemaIcon /> : <HomeIcon />} {watchLocationLabel(m.watch_location)}
            </span>
          </div>
        )}

        {m.comments && (
          <div className="line-clamp-2 rounded-r-[4px] border-l-2 border-gold bg-white/[0.015] px-2.5 py-[7px] text-[0.76rem] leading-normal font-light text-ink-secondary italic opacity-80 transition-all group-hover:opacity-100">
            "{m.comments}"
          </div>
        )}
      </div>
    </article>
  )
}
