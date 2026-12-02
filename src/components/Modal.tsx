import { useEffect, useId, useRef, type ReactNode } from 'react'
import { CloseIcon } from './icons'

interface ModalProps {
  title: string
  /** Small line under the title, e.g. the current step. */
  subtitle?: ReactNode
  /** Tailwind max-width class for the panel. */
  width?: string
  onClose: () => void
  children: ReactNode
  /** Sticky footer (actions). */
  footer?: ReactNode
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Accessible modal dialog: Escape closes it, Tab stays inside it, the page
 * behind does not scroll, and focus returns to the opener on close.
 * Clicking the backdrop does not close it, so typed input is never lost by a stray click.
 */
export function Modal({ title, subtitle, width = 'max-w-[640px]', onClose, children, footer }: ModalProps) {
  const titleId = useId()
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    if (!panel.current?.contains(document.activeElement)) {
      panel.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    }
    return () => {
      document.body.style.overflow = overflow
      opener?.focus?.()
    }
  }, [])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.defaultPrevented) return // already handled inside the dialog (e.g. a popover closed itself)
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'Tab' && panel.current) {
        const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
        if (items.length === 0) return
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-200 flex items-start justify-center overflow-y-auto bg-[rgba(4,5,9,0.78)] px-4 py-[6vh] backdrop-blur-[6px] animate-[fade-in-backdrop_0.2s_ease-out]">
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative w-full ${width} animate-fade-up-reveal rounded-lg border border-line-light bg-card shadow-[0_24px_64px_rgba(0,0,0,0.65),0_0_0_1px_rgba(196,148,58,0.06)]`}
      >
        <div className="flex items-center justify-between border-b border-line-subtle px-6 py-4">
          <div>
            <h2 id={titleId} className="font-display text-[1.35rem] leading-tight font-extrabold tracking-[-0.01em] text-ink">
              {title}
            </h2>
            {subtitle && <p className="mt-1 text-[0.7rem] font-semibold tracking-[0.08em] text-ink-secondary uppercase">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="cursor-pointer rounded-full p-1.5 text-ink-secondary transition-all hover:bg-white/[0.04] hover:text-ink"
          >
            <CloseIcon />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2.5 border-t border-line-subtle px-6 py-4">{footer}</div>}
      </div>
    </div>
  )
}
