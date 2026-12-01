import { site } from '../config/site'
import { GitHubIcon } from './icons'

export function Footer() {
  return (
    <footer className="relative z-1 py-7">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-10 max-tablet:px-6 max-phone:flex-col max-phone:text-center">
        <div className="flex items-center gap-2.5 text-[0.8rem] text-ink-muted">
          <span className="text-[0.92rem] font-extrabold tracking-[-0.02em] text-ink-secondary">
            Film<span className="text-gold">Log</span>
          </span>
          <span className="text-ink-dim">·</span>
          <span>
            Based on{' '}
            <a
              href={site.credit.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-ink-secondary no-underline transition-all hover:text-gold"
            >
              {site.credit.name}
            </a>{' '}
            by <strong className="font-semibold text-ink-secondary">{site.credit.author}</strong>
          </span>
        </div>
        <div>
          <a
            href={site.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-line-medium bg-[rgba(15,18,34,0.8)] px-5 py-2 text-[0.8rem] font-semibold text-ink-secondary no-underline transition-all hover:-translate-y-px hover:border-[rgba(196,148,58,0.28)] hover:bg-elevated hover:text-gold hover:shadow-[0_4px_18px_rgba(0,0,0,0.35)]"
          >
            <GitHubIcon />
            <span>GitHub Repo</span>
          </a>
        </div>
      </div>
    </footer>
  )
}
