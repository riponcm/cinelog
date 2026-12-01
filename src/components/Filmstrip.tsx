import { useState } from 'react'
import type { Movie } from '../types/movie'

const HOLES = Array.from({ length: 12 })

/** Frames per half of the loop, so a short reel still fills the strip. */
const MIN_FRAMES = 3

interface Frame {
  url: string
  caption: string
}

/** Posters to show, repeated until there are at least MIN_FRAMES. */
function buildReel(movies: Movie[]): Frame[] {
  const frames = movies.flatMap((m) => (m.poster ? [{ url: m.poster, caption: m.name }] : []))
  if (frames.length === 0) return []
  const reel = [...frames]
  while (reel.length < MIN_FRAMES) reel.push(...frames)
  return reel
}

function FilmHoles() {
  return (
    <div className="z-2 flex w-6 shrink-0 flex-col justify-between bg-[#030406] py-2.5" aria-hidden="true">
      {HOLES.map((_, i) => (
        <span key={i} className="mx-auto block h-2 w-3 rounded-[2px] bg-[#181a28] shadow-[inset_0_1px_2px_rgba(0,0,0,0.7)]" />
      ))}
    </div>
  )
}

function FrameView({ frame }: { frame: Frame }) {
  const [broken, setBroken] = useState(false)
  return (
    <div className="group relative w-full shrink-0 overflow-hidden" style={broken ? { display: 'none' } : undefined}>
      <img
        src={frame.url}
        alt={frame.caption}
        loading="lazy"
        onError={() => setBroken(true)}
        className="block h-[150px] w-full object-cover brightness-90 contrast-110 saturate-70 transition-all duration-350 group-hover:scale-105 group-hover:brightness-100 group-hover:saturate-100 max-tablet:h-[78px]"
      />
      <div className="absolute inset-x-0 bottom-0 bg-[linear-gradient(to_top,rgba(0,0,0,0.8),transparent)] px-2.5 pt-5 pb-2 opacity-0 transition-all group-hover:opacity-100">
        <div className="text-center text-[0.6rem] font-medium tracking-[0.05em] text-white/75">{frame.caption}</div>
      </div>
    </div>
  )
}

/** Vertically scrolling film reel of the visitor's movie posters. */
export function Filmstrip({ movies }: { movies: Movie[] }) {
  const reel = buildReel(movies)
  // Rendered twice so the -50% scroll loops seamlessly.
  const frames = [...reel, ...reel]
  return (
    <div className="max-w-[390px] flex-1 animate-fade-up [animation-delay:0.25s] max-tablet:max-w-full">
      <div className="flex h-[380px] overflow-hidden rounded-lg bg-[#040509] shadow-[0_24px_64px_rgba(0,0,0,0.65),0_0_0_1px_rgba(255,255,255,0.03)] max-tablet:h-60">
        <FilmHoles />
        <div className="relative flex-1 overflow-hidden before:pointer-events-none before:absolute before:inset-0 before:z-2 before:bg-[linear-gradient(to_bottom,rgba(4,5,9,0.7)_0%,transparent_18%,transparent_82%,rgba(4,5,9,0.7)_100%)] before:content-[''] after:pointer-events-none after:absolute after:inset-0 after:z-1 after:bg-film-noise after:mix-blend-overlay after:content-['']">
          {reel.length > 0 && (
            <div
              className="flex animate-film-scroll flex-col gap-[3px] py-[3px] hover:[animation-play-state:paused]"
              style={{ animationDuration: `${reel.length * 3}s` }}
            >
              {frames.map((frame, i) => (
                <FrameView key={i} frame={frame} />
              ))}
            </div>
          )}
        </div>
        <FilmHoles />
      </div>
      <div className="mt-3.5 text-center text-[0.6rem] font-bold tracking-[0.24em] text-ink-dim uppercase">
        memories on film
      </div>
    </div>
  )
}
