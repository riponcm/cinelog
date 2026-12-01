/** Placeholder poster image URL (via.placeholder.com) showing `text`. */
export function placeholderPoster(width: number, height: number, text: string, bg = '131620', fg = '565b73'): string {
  return `https://via.placeholder.com/${width}x${height}/${bg}/${fg}?text=${encodeURIComponent(text)}`
}
