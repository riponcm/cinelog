import { useState } from 'react'
import type { MemoryPhoto } from '../config/site'

const HOLES = Array.from({ length: 12 })

function FilmHoles() {
  return (
    <div className="z-2 flex w-6 shrink-0 flex-col justify-between bg-[#030406] py-2.5" aria-hidden="true">
      {HOLES.map((_, i) => (
        <span key={i} className="mx-auto block h-2 w-3 rounded-[2px] bg-[#181a28] shadow-[inset_0_1px_2px_rgba(0,0,0,0.7)]" />
      ))}
    </div>
  )
}

function Frame({ photo }: { photo: MemoryPhoto }) {
  const [broken, setBroken] = useState(false)
  return (
    <div className="group relative w-full shrink-0 overflow-hidden" style={broken ? { display: 'none' } : undefined}>
      <img
        src={photo.url}
        alt={photo.caption}
        loading="lazy"
        style={{ objectPosition: photo.focus || 'center' }}
        onError={() => setBroken(true)}
        className="block h-[150px] w-full object-cover brightness-90 contrast-110 saturate-70 transition-all duration-350 group-hover:scale-105 group-hover:brightness-100 group-hover:saturate-100 max-tablet:h-[78px]"
      />
      <div className="absolute inset-x-0 bottom-0 bg-[linear-gradient(to_top,rgba(0,0,0,0.8),transparent)] px-2.5 pt-5 pb-2 opacity-0 transition-all group-hover:opacity-100">
        <div className="text-center text-[0.6rem] font-medium tracking-[0.05em] text-white/75">{photo.caption}</div>
      </div>
    </div>
  )
}

/** Vertically scrolling film reel of personal photos ("memories on film"). */
export function Filmstrip({ photos }: { photos: MemoryPhoto[] }) {
  // Rendered twice so the -50% scroll loops seamlessly.
  const frames = [...photos, ...photos]
  return (
    <div className="max-w-[390px] flex-1 animate-fade-up [animation-delay:0.25s] max-tablet:max-w-full">
      <div className="flex h-[380px] overflow-hidden rounded-lg bg-[#040509] shadow-[0_24px_64px_rgba(0,0,0,0.65),0_0_0_1px_rgba(255,255,255,0.03)] max-tablet:h-60">
        <FilmHoles />
        <div className="relative flex-1 overflow-hidden before:pointer-events-none before:absolute before:inset-0 before:z-2 before:bg-[linear-gradient(to_bottom,rgba(4,5,9,0.7)_0%,transparent_18%,transparent_82%,rgba(4,5,9,0.7)_100%)] before:content-[''] after:pointer-events-none after:absolute after:inset-0 after:z-1 after:bg-film-noise after:mix-blend-overlay after:content-['']">
          {photos.length > 0 && (
            <div
              className="flex animate-film-scroll flex-col gap-[3px] py-[3px] hover:[animation-play-state:paused]"
              style={{ animationDuration: `${photos.length * 3}s` }}
            >
              {frames.map((photo, i) => (
                <Frame key={i} photo={photo} />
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
