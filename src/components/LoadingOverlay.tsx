import { useEffect, useState } from 'react'

export type LoadStatus = 'loading' | 'ready' | 'error'

interface LoadingOverlayProps {
  status: LoadStatus
  error?: string
}

/** Delay before fading out once loading finishes (as in the original). */
const HIDE_DELAY_MS = 600

export function LoadingOverlay({ status, error }: LoadingOverlayProps) {
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    if (status !== 'ready') return
    const timer = setTimeout(() => setHidden(true), HIDE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [status])

  return (
    <div
      className={`fixed inset-0 z-1000 flex items-center justify-center bg-deep transition-[opacity,visibility] duration-500 ease-[ease] ${
        hidden ? 'pointer-events-none invisible opacity-0' : ''
      }`}
      role="status"
    >
      <div className="text-center">
        {status === 'error' ? (
          <>
            <p className="text-[0.84rem] tracking-[0.04em] text-[#e06848]">Error loading movies. Check console for details.</p>
            <p className="mt-2 text-[0.8rem] tracking-[0.04em] text-[#565b73]">{error}</p>
          </>
        ) : (
          <>
            <div className="mx-auto mb-[18px] size-10 animate-spinner rounded-full border-2 border-line-light border-t-gold" />
            <p className="text-[0.84rem] tracking-[0.04em] text-ink-muted">Loading your collection...</p>
          </>
        )}
      </div>
    </div>
  )
}
