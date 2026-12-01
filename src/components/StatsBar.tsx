import { Fragment } from 'react'
import type { CollectionStats } from '../lib/stats'

export function StatsBar({ stats }: { stats: CollectionStats }) {
  const items = [
    [stats.total, 'Total Films'],
    [stats.avgImdb, 'Avg IMDb'],
    [stats.avgPersonal, 'Avg My Rating'],
    [stats.totalRewatches, 'Total Rewatches'],
    [stats.genreCount, 'Genres Explored'],
  ] as const

  return (
    <section className="relative z-1 border-y border-line-subtle bg-[linear-gradient(180deg,var(--color-card)_0%,rgba(11,13,24,0.5)_100%)]">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-center gap-13 px-10 py-9 max-tablet:gap-7 max-tablet:px-6 max-tablet:py-7 max-phone:gap-x-7 max-phone:gap-y-4">
        {items.map(([value, label], i) => (
          <Fragment key={label}>
            {i > 0 && (
              <div className="h-[42px] w-px bg-[linear-gradient(to_bottom,transparent,var(--color-line-medium),transparent)] max-phone:hidden" />
            )}
            <div className="flex flex-col items-center gap-[7px]">
              <span className="bg-gradient-hero bg-clip-text font-mono text-[2rem] leading-none font-bold text-transparent">
                {value}
              </span>
              <span className="text-[0.66rem] font-bold tracking-[0.14em] text-ink-muted uppercase">{label}</span>
            </div>
          </Fragment>
        ))}
      </div>
    </section>
  )
}
