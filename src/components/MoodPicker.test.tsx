/**
 * MoodPicker — choose up to 5 mood tags from presets or add your own.
 * Inputs to the custom-tag box are designed with equivalence classes
 * (EP-MOODTAG-*) and boundary values (BVA-MOODTAG-*).
 */
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { MoodPicker } from './MoodPicker'
import { MOOD_PRESETS } from './moodStyles'

/** Render the picker with real state so clicks accumulate like in the app. */
function setup(initial: string[] = []) {
  const changes = vi.fn()
  function Harness() {
    const [value, setValue] = useState(initial)
    return (
      <>
        <label htmlFor="moods">Moods</label>
        <MoodPicker
          id="moods"
          value={value}
          onChange={(next) => {
            changes(next)
            setValue(next)
          }}
        />
        <button type="button">Somewhere else</button>
      </>
    )
  }
  const user = userEvent.setup()
  render(<Harness />)
  const open = () => user.click(screen.getByRole('button', { name: /^Moods/ }))
  const panel = () => within(screen.getByRole('group', { name: 'Mood options' }))
  const selected = () => changes.mock.calls.at(-1)?.[0] as string[] | undefined
  return { user, open, panel, selected }
}

describe('MoodPicker — opening', () => {
  it('MOOD-1 starts closed and opens a panel with every preset mood', async () => {
    const { open, panel } = setup()
    expect(screen.queryByRole('group', { name: 'Mood options' })).not.toBeInTheDocument()
    await open()
    expect(panel().getAllByRole('button', { pressed: false })).toHaveLength(MOOD_PRESETS.length)
    expect(MOOD_PRESETS).toHaveLength(13)
  })

  it('MOOD-2 Escape and clicking elsewhere close the panel', async () => {
    const { user, open } = setup()
    await open()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('group', { name: 'Mood options' })).not.toBeInTheDocument()
    await open()
    await user.click(screen.getByRole('button', { name: 'Somewhere else' }))
    expect(screen.queryByRole('group', { name: 'Mood options' })).not.toBeInTheDocument()
  })
})

describe('MoodPicker — presets', () => {
  it('MOOD-3 clicking a preset selects it; clicking again removes it', async () => {
    const { user, open, panel, selected } = setup()
    await open()
    await user.click(panel().getByRole('button', { name: 'Dark' }))
    expect(selected()).toEqual(['Dark'])
    expect(panel().getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(panel().getByRole('button', { name: 'Dark' }))
    expect(selected()).toEqual([])
  })

  it('MOOD-4 chosen moods appear as chips that can be removed', async () => {
    const { user, selected } = setup(['Dark', 'Epic'])
    expect(screen.getByText('Dark')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Remove Dark' }))
    expect(selected()).toEqual(['Epic'])
  })

  it('MOOD-5 keeps the order in which moods were chosen', async () => {
    const { user, open, panel, selected } = setup()
    await open()
    await user.click(panel().getByRole('button', { name: 'Epic' }))
    await user.click(panel().getByRole('button', { name: 'Dark' }))
    expect(selected()).toEqual(['Epic', 'Dark'])
  })
})

describe('MoodPicker — custom moods (equivalence classes)', () => {
  it('EP-MOODTAG-1 a new word is added with Enter and the box is cleared', async () => {
    const { user, open, panel, selected } = setup()
    await open()
    await user.type(panel().getByLabelText('Add your own mood'), 'Nostalgic{Enter}')
    expect(selected()).toEqual(['Nostalgic'])
    expect(panel().getByLabelText('Add your own mood')).toHaveValue('')
  })

  it('EP-MOODTAG-2 the Add button works too, and spaces around it are trimmed', async () => {
    const { user, open, panel, selected } = setup()
    await open()
    await user.type(panel().getByLabelText('Add your own mood'), '  Cozy  ')
    await user.click(panel().getByRole('button', { name: 'Add' }))
    expect(selected()).toEqual(['Cozy'])
  })

  it('EP-MOODTAG-3 an empty or blank entry is ignored', async () => {
    const { user, open, panel, selected } = setup()
    await open()
    await user.type(panel().getByLabelText('Add your own mood'), '   {Enter}')
    expect(selected()).toBeUndefined()
  })

  it('EP-MOODTAG-4 a mood already chosen (any case) is not added twice', async () => {
    const { user, open, panel, selected } = setup(['Dark'])
    await open()
    await user.type(panel().getByLabelText('Add your own mood'), 'dark{Enter}')
    expect(selected()).toBeUndefined()
    expect(panel().getByText('Already added.')).toBeInTheDocument()
  })

  it('EP-MOODTAG-5 typing a preset name selects that preset (with its colour)', async () => {
    const { user, open, panel, selected } = setup()
    await open()
    await user.type(panel().getByLabelText('Add your own mood'), 'epic{Enter}')
    expect(selected()).toEqual(['Epic'])
  })

  it('EP-MOODTAG-6 non-Latin text is accepted', async () => {
    const { user, open, panel, selected } = setup()
    await open()
    await user.type(panel().getByLabelText('Add your own mood'), '懷舊{Enter}')
    expect(selected()).toEqual(['懷舊'])
  })
})

describe('MoodPicker — limits (boundary values)', () => {
  it('BVA-MOODTAG-1 with 4 chosen, a 5th can still be added', async () => {
    const { user, open, panel, selected } = setup(['Dark', 'Epic', 'Drama', 'Sport'])
    await open()
    await user.click(panel().getByRole('button', { name: 'Classic' }))
    expect(selected()).toHaveLength(5)
  })

  it('BVA-MOODTAG-2 with 5 chosen, other presets and the custom box are disabled', async () => {
    const { open, panel } = setup(['Dark', 'Epic', 'Drama', 'Sport', 'Classic'])
    await open()
    expect(panel().getByRole('button', { name: 'Inspiring' })).toBeDisabled()
    expect(panel().getByRole('button', { name: 'Dark' })).toBeEnabled() // can still be removed
    expect(panel().getByLabelText('Add your own mood')).toBeDisabled()
    expect(screen.getByText('5 / 5')).toBeInTheDocument()
  })

  it('BVA-MOODTAG-3 a custom mood can be 20 characters but not 21', async () => {
    const { user, open, panel, selected } = setup()
    await open()
    await user.type(panel().getByLabelText('Add your own mood'), `${'a'.repeat(21)}{Enter}`)
    expect(selected()).toEqual(['a'.repeat(20)])
  })
})
