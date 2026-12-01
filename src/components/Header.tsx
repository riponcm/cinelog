import { ClockIcon, FilmIcon, LogoIcon } from './icons'

interface HeaderProps {
  movieCount: number
  watchTime: { hours: number; minutes: number }
}

const counter =
  'flex items-center gap-[7px] rounded-full border border-line-light bg-white/[0.025] px-4 py-[7px] text-[0.8rem] font-medium text-ink-secondary transition-all hover:border-[rgba(196,148,58,0.18)] hover:text-ink'
const counterIcon = 'inline-flex items-center'
const hoursValue = 'font-mono font-semibold text-gold'

export function Header({ movieCount, watchTime }: HeaderProps) {
  return (
    <header className="sticky top-0 z-100 border-b border-line-subtle bg-[rgba(6,7,13,0.88)] backdrop-blur-[24px] after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-gradient-accent-line after:opacity-30 after:content-['']">
      <div className="mx-auto flex h-18 max-w-[1320px] items-center justify-between px-10 max-tablet:px-6">
        <a href="#" aria-label="FilmLog" className="group flex items-center gap-3 text-ink no-underline">
          <div className="size-[34px] text-gold transition-all duration-350 group-hover:-rotate-8 group-hover:scale-110 group-hover:text-gold-light">
            <LogoIcon />
          </div>
          <span className="font-body text-[1.45rem] font-extrabold tracking-[-0.04em]">
            Film<span className="text-gold">Log</span>
          </span>
        </a>

        <nav className="flex items-center gap-3 max-tablet:gap-2">
          <span
            className={`${counter} border-[rgba(196,148,58,0.1)] bg-[linear-gradient(135deg,rgba(196,148,58,0.06),rgba(184,88,112,0.04))] max-tablet:hidden`}
          >
            <span className={`${counterIcon} text-rose`}>
              <ClockIcon size={13} />
            </span>
            <span className={hoursValue}>{watchTime.hours}</span>h{' '}
            <span className={hoursValue}>{watchTime.minutes}</span>m Watched
          </span>
          <span className={counter}>
            <span className={`${counterIcon} text-gold`}>
              <FilmIcon size={13} />
            </span>
            <span>{movieCount}</span> Films Watched
          </span>
        </nav>
      </div>
    </header>
  )
}
