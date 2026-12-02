import { StarIcon } from './icons'

const STARS = Array.from({ length: 10 }, (_, i) => i + 1)

/** The rating as a number for display: blank or invalid → 0, clamped to 0–10. */
function displayValue(value: string): number {
  const n = Number(value.trim())
  return value.trim() === '' || Number.isNaN(n) ? 0 : Math.min(10, Math.max(0, n))
}

interface StarRatingProps {
  /** The rating as typed (may be blank or invalid while editing). */
  value: string
  onChange: (value: string) => void
}

/**
 * Ten clickable stars for a 0–10 rating. Clicking sets a whole number;
 * a decimal typed elsewhere (7.5) partly fills the next star.
 */
export function StarRating({ value, onChange }: StarRatingProps) {
  const rating = displayValue(value)
  return (
    <div className="flex items-center gap-0.5">
      {STARS.map((n) => {
        const fill = Math.min(1, Math.max(0, rating - (n - 1)))
        return (
          <button
            key={n}
            type="button"
            onClick={() => onChange(String(n))}
            aria-label={`Rate ${n} out of 10`}
            aria-pressed={rating >= n}
            className="group/star relative cursor-pointer p-0.5 text-[#5c6688] transition-all hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(196,148,58,0.4)] rounded-[4px]"
          >
            {/* The fill is measured against the star itself, not the padded button. */}
            <span className="relative block">
              <StarIcon size={20} />
              <span data-fill className="absolute inset-y-0 left-0 overflow-hidden text-gold" style={{ width: `${fill * 100}%` }}>
                <StarIcon size={20} className="max-w-none" />
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
