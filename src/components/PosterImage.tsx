import { useState, type ImgHTMLAttributes } from 'react'

interface PosterImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string | null
  /** Shown when there is no poster or it fails to load. */
  fallback: string
}

export function PosterImage({ src, fallback, alt, ...props }: PosterImageProps) {
  const [failed, setFailed] = useState(false)
  return (
    <img
      src={!src || failed ? fallback : src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      {...props}
    />
  )
}
