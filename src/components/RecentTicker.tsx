import type { CSSProperties } from 'react'
import { placeholderPoster } from '../lib/placeholder'
import type { Movie } from '../types/movie'
import { StarIcon } from './icons'
import { PosterImage } from './PosterImage'

function TickerCard({ movie, hidden }: { movie: Movie; hidden?: boolean }) {
  return (
    <a
      className="group/card relative flex-[0_0_165px] cursor-pointer overflow-hidden rounded-md border border-line-subtle bg-card no-underline transition-[translate,scale,box-shadow,border-color] duration-300 ease-[ease] hover:z-2 hover:-translate-y-2 hover:scale-103 hover:border-[rgba(196,148,58,0.25)] hover:shadow-[0_20px_48px_rgba(0,0,0,0.6),0_0_0_1px_rgba(196,148,58,0.22)] max-phone:flex-[0_0_140px]"
      href={movie.imdb_link}
      target="_blank"
      rel="noopener noreferrer"
      title={movie.name}
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
    >
      <PosterImage
        src={movie.poster}
        fallback={placeholderPoster(200, 280, movie.name)}
        alt={movie.name}
        className="block h-[245px] w-full object-cover saturate-90 transition-[scale,filter] duration-300 ease-[ease] group-hover/card:scale-105 group-hover/card:saturate-108 max-phone:h-[205px]"
      />
      <div className="absolute inset-x-0 bottom-0 bg-[linear-gradient(to_top,rgba(6,7,13,0.98)_0%,rgba(6,7,13,0.4)_60%,transparent_100%)] px-2.5 pt-11 pb-3">
        <div className="mb-[3px] truncate text-[0.78rem] leading-[1.3] font-bold text-ink">{movie.name}</div>
        <div className="flex items-center gap-1 text-[0.64rem] font-semibold tracking-[0.02em] text-gold">
          <StarIcon size={9} />
          {movie.imdb_rating} · {movie.year || ''}
        </div>
      </div>
    </a>
  )
}

/** "Recently Added" — an endlessly scrolling row of the latest watched films. */
export function RecentTicker({ movies }: { movies: Movie[] }) {
  // 3 seconds per card, as in the original design.
  const speed = { '--ticker-speed': `${movies.length * 3}s` } as CSSProperties
  return (
    <div className="mt-15 animate-fade-up [animation-delay:0.15s]">
      <h2 className="mb-5 flex items-center gap-3 text-[0.68rem] font-bold tracking-[0.2em] text-ink-muted uppercase after:h-px after:max-w-[100px] after:flex-1 after:bg-[linear-gradient(to_right,var(--color-line-light),transparent)] after:content-['']">
        Recently Added
      </h2>
      <div className="group/ticker overflow-hidden pt-2 pb-3 [mask-image:linear-gradient(to_right,transparent_0%,#000_5%,#000_95%,transparent_100%)]">
        <div className="flex w-max animate-ticker gap-3.5 group-hover/ticker:[animation-play-state:paused]" style={speed}>
          {movies.map((m) => (
            <TickerCard key={m.id} movie={m} />
          ))}
          {/* Duplicate set for the seamless infinite loop. */}
          {movies.map((m) => (
            <TickerCard key={`copy-${m.id}`} movie={m} hidden />
          ))}
        </div>
      </div>
    </div>
  )
}
