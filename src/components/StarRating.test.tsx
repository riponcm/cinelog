import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { StarRating } from './StarRating'

const pressed = () =>
  screen.getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') === 'true').length

describe('StarRating', () => {
  it('STAR-1 shows ten stars', () => {
    render(<StarRating value="" onChange={() => {}} />)
    expect(screen.getAllByRole('button')).toHaveLength(10)
  })

  it('STAR-2 clicking a star reports that whole number', async () => {
    const onChange = vi.fn()
    render(<StarRating value="" onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Rate 7 out of 10' }))
    expect(onChange).toHaveBeenCalledWith('7')
  })

  it.each([
    ['STAR-3', 'blank', '', 0],
    ['STAR-4', 'whole number', '7', 7],
    ['STAR-5', 'one decimal fills the stars below it', '7.5', 7],
    ['STAR-6', 'not a number', 'abc', 0],
    ['STAR-7', 'above 10 is shown as 10', '42', 10],
    ['STAR-8', 'below 0 is shown as 0', '-3', 0],
  ])('%s %s (%j) → %i stars pressed', (_id, _class, value, count) => {
    render(<StarRating value={value} onChange={() => {}} />)
    expect(pressed()).toBe(count)
  })

  it('STAR-9 a decimal partly fills the next star', () => {
    render(<StarRating value="7.5" onChange={() => {}} />)
    const eighth = screen.getByRole('button', { name: 'Rate 8 out of 10' })
    expect(eighth.querySelector('[data-fill]')).toHaveStyle({ width: '50%' })
  })
})
