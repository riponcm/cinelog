import { site } from '../config/site'
import type { Movie } from '../types/movie'
import { Filmstrip } from './Filmstrip'
import { RecentTicker } from './RecentTicker'

export function Hero({ recentMovies }: { recentMovies: Movie[] }) {
  return (
    <section className="relative z-1 mx-auto max-w-[1320px] px-10 pt-22 pb-13 max-tablet:px-6 max-tablet:pt-13 max-tablet:pb-9">
      <div className="flex items-center justify-between gap-14 max-tablet:flex-col max-tablet:gap-9">
        <div className="max-w-[540px] shrink-0 animate-fade-up">
          <p className="mb-5 inline-flex items-center gap-2.5 text-[0.7rem] font-bold tracking-[0.2em] text-gold uppercase opacity-85 before:inline-block before:h-px before:w-[26px] before:bg-gold before:opacity-60 before:content-['']">
            {site.heroEyebrow}
          </p>
          <h1 className="mb-6 font-display text-[clamp(3rem,6vw,5rem)] leading-[1.04] font-black tracking-[-0.025em] max-phone:text-[2.4rem]">
            My <span className="bg-gradient-hero bg-clip-text text-transparent">Watched</span>
            <br />
            Movie List
          </h1>
          <p className="max-w-[440px] text-[1.05rem] leading-[1.75] font-light text-ink-secondary">{site.heroSubtitle}</p>
        </div>

        <Filmstrip movies={recentMovies} />
      </div>

      {recentMovies.length > 0 && <RecentTicker movies={recentMovies} />}
    </section>
  )
}
