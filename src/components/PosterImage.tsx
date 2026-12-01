import { useState, type ImgHTMLAttributes } from 'react'

interface PosterImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string | null
  /** Shown when there is no poster. */
  fallback: string
  /** Shown when the poster fails to load (defaults to `fallback`). */
  errorFallback?: string
}

export function PosterImage({ src, fallback, errorFallback = fallback, alt, ...props }: PosterImageProps) {
  const [failed, setFailed] = useState(false)
  return (
    <img
      src={failed ? errorFallback : src || fallback}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      {...props}
    />
  )
}
