/**
 * Integration tests for editing and deleting a film (EDIT-INT-*).
 *
 * The app is rendered with its real hooks, services and jsdom's localStorage;
 * MSW answers OMDb (which supplies posters and genres when the list loads).
 */
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { STORAGE_KEY } from '../services/storage'
import { resetOmdb, server } from '../test/omdbServer'

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
beforeEach(() => vi.stubEnv('VITE_OMDB_API_KEY', 'test-key'))
afterEach(() => {
  resetOmdb()
  window.localStorage.clear()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})
afterAll(() => server.close())

/** The Dark Knight (tt0468569) as saved by an earlier visit. */
const tdk = {
  id: 1,
  imdb_id: 'tt0468569',
  imdb_link: 'https://www.imdb.com/title/tt0468569/',
  personal_rating: 8,
  mood_labels: ['Dark', 'Nostalgic'],
  comments: 'Why so serious?',
  rewatch_count: 2,
  watch_date: '2024-03-01',
  watched_with: ['Nabil', 'Saiful'],
  watch_location: 1,
}
const shawshank = { id: 2, imdb_id: 'tt0111161', personal_rating: 9, watched_with: [0], watch_date: "Can't remember" }

function seed(entries: object[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, entries }))
}
const saved = () => JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{"entries":[]}').entries as Record<string, unknown>[]
const card = (title: string) => screen.getByRole('heading', { level: 3, name: title }).closest('article') as HTMLElement

/** Render the app with `entries` saved and open the editor for `title`. */
async function openEditor(title = 'The Dark Knight', entries: object[] = [tdk, shawshank]) {
  seed(entries)
  const user = userEvent.setup()
  render(<App />)
  await user.click(await screen.findByRole('button', { name: title }))
  const dialog = within(await screen.findByRole('dialog', { name: 'Edit film' }))
  return { user, dialog }
}

describe('opening the editor', () => {
  it('EDIT-INT-1 clicking a film opens the editor with everything filled in', async () => {
    const { dialog } = await openEditor()
    expect(dialog.getByText('The Dark Knight')).toBeInTheDocument()
    expect(dialog.getByLabelText('Your rating')).toHaveValue('8')
    expect(dialog.getByLabelText('Watched on')).toHaveValue('2024-03-01')
    expect(dialog.getByLabelText('Times rewatched')).toHaveValue('2')
    expect(dialog.getByLabelText('Cinema')).toBeChecked()
    expect(dialog.getByLabelText('Watched with')).toHaveValue('Nabil, Saiful')
    expect(dialog.getByRole('button', { name: 'Remove Dark' })).toBeInTheDocument()
    expect(dialog.getByRole('button', { name: 'Remove Nostalgic' })).toBeInTheDocument()
    expect(dialog.getByLabelText('Notes')).toHaveValue('Why so serious?')
    expect(dialog.queryByText(/Step 1 of 2/)).not.toBeInTheDocument()
  })

  it('EDIT-INT-2 shows the genres from IMDb, separately from the moods', async () => {
    const { dialog } = await openEditor()
    const genres = within(dialog.getByRole('list', { name: 'Genres' }))
    expect(genres.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Action', 'Crime', 'Drama'])
    expect(dialog.getByText('Genre · from IMDb')).toBeInTheDocument()
    expect(genres.queryByText('Dark')).not.toBeInTheDocument()
  })

  it('EDIT-INT-3 links to the film on IMDb in a new tab', async () => {
    const { dialog } = await openEditor()
    const link = dialog.getByRole('link', { name: 'View on IMDb' })
    expect(link).toHaveAttribute('href', 'https://www.imdb.com/title/tt0468569/')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
  })

  it('EDIT-INT-4 "Can\'t remember" and "watched alone" open as they were saved', async () => {
    const { dialog } = await openEditor('The Shawshank Redemption')
    expect(dialog.getByLabelText("Can't remember")).toBeChecked()
    expect(dialog.getByLabelText('Watched on')).toBeDisabled()
    expect(dialog.getByLabelText('Watched alone')).toBeChecked()
  })

  it('EDIT-INT-5 a film can be opened from the keyboard', async () => {
    seed([tdk])
    const user = userEvent.setup()
    render(<App />)
    const title = await screen.findByRole('button', { name: 'The Dark Knight' })
    title.focus()
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('dialog', { name: 'Edit film' })).toBeInTheDocument()
  })
})

describe('saving changes', () => {
  it('EDIT-INT-6 changes are saved, shown on the card and kept in storage', async () => {
    const { user, dialog } = await openEditor()
    await user.clear(dialog.getByLabelText('Your rating'))
    await user.type(dialog.getByLabelText('Your rating'), '9.5')
    await user.click(dialog.getByLabelText('Moods'))
    await user.click(dialog.getByRole('button', { name: 'Epic' }))
    await user.click(dialog.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(within(card('The Dark Knight')).getByText('Me 9.5')).toBeInTheDocument()
    expect(within(card('The Dark Knight')).getByText('Epic')).toBeInTheDocument()
    expect(saved()[0]).toMatchObject({ id: 1, imdb_id: 'tt0468569', personal_rating: 9.5, mood_labels: ['Dark', 'Nostalgic', 'Epic'] })
    expect(saved()).toHaveLength(2)
  })

  it('EDIT-INT-7 an unrelated edit keeps "Can\'t remember" and "watched alone"', async () => {
    const { user, dialog } = await openEditor('The Shawshank Redemption')
    await user.type(dialog.getByLabelText('Notes'), 'Hope.')
    await user.click(dialog.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(saved()[1]).toMatchObject({ comments: 'Hope.' }))
    expect(saved()[1]).toMatchObject({ watch_date: "Can't remember", watched_with: ['0'] })
    expect(within(card('The Shawshank Redemption')).getByText('Alone')).toBeInTheDocument()
  })

  it('EDIT-INT-8 an invalid value is shown next to its field and nothing is saved', async () => {
    const { user, dialog } = await openEditor()
    const before = window.localStorage.getItem(STORAGE_KEY)
    await user.clear(dialog.getByLabelText('Your rating'))
    await user.type(dialog.getByLabelText('Your rating'), '11')
    await user.click(dialog.getByRole('button', { name: 'Save changes' }))
    expect(dialog.getByLabelText('Your rating')).toHaveAccessibleDescription('Rating must be between 0 and 10.')
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(before)
  })

  it('EDIT-INT-9 Cancel throws the changes away', async () => {
    const { user, dialog } = await openEditor()
    await user.clear(dialog.getByLabelText('Your rating'))
    await user.type(dialog.getByLabelText('Your rating'), '3')
    await user.click(dialog.getByRole('button', { name: 'Cancel' }))
    expect(within(card('The Dark Knight')).getByText('Me 8')).toBeInTheDocument()
    expect(saved()[0]).toMatchObject({ personal_rating: 8 })
  })

  it('EDIT-INT-10 a full storage is reported and the card keeps its old values', async () => {
    const { user, dialog } = await openEditor()
    await user.clear(dialog.getByLabelText('Your rating'))
    await user.type(dialog.getByLabelText('Your rating'), '3')
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    })
    await user.click(dialog.getByRole('button', { name: 'Save changes' }))
    expect(await dialog.findByRole('alert')).toHaveTextContent("Couldn't save. Your browser storage may be full or blocked.")
    expect(within(card('The Dark Knight')).getByText('Me 8')).toBeInTheDocument()
  })

  it('EDIT-INT-11 a film removed in another tab is reported instead of re-created', async () => {
    const { user, dialog } = await openEditor()
    seed([shawshank]) // another tab deleted The Dark Knight
    await user.click(dialog.getByRole('button', { name: 'Save changes' }))
    expect(await dialog.findByRole('alert')).toHaveTextContent('This film is no longer in your watchlist.')
    expect(saved().map((e) => e.id)).toEqual([2])
  })
})

describe('deleting', () => {
  it('EDIT-INT-12 Delete asks first; "Keep it" cancels', async () => {
    const { user, dialog } = await openEditor()
    await user.click(dialog.getByRole('button', { name: 'Delete' }))
    expect(dialog.getByText('Delete "The Dark Knight" from your watchlist?')).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Keep it' }))
    expect(dialog.queryByText(/from your watchlist\?/)).not.toBeInTheDocument()
    expect(saved()).toHaveLength(2)
  })

  it('EDIT-INT-13 confirming removes the film from the list, the counts and storage', async () => {
    const { user, dialog } = await openEditor()
    await user.click(dialog.getByRole('button', { name: 'Delete' }))
    await user.click(dialog.getByRole('button', { name: 'Delete film' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.queryByRole('heading', { level: 3, name: 'The Dark Knight' })).not.toBeInTheDocument()
    expect(screen.getByText(/Films Watched/)).toHaveTextContent('1 Films Watched')
    expect(saved().map((e) => e.id)).toEqual([2])
  })

  it('EDIT-INT-14 deleting the last film shows the empty watchlist', async () => {
    const { user, dialog } = await openEditor('The Dark Knight', [tdk])
    await user.click(dialog.getByRole('button', { name: 'Delete' }))
    await user.click(dialog.getByRole('button', { name: 'Delete film' }))
    expect(await screen.findByRole('heading', { name: 'Your watchlist is empty' })).toBeInTheDocument()
  })

  it('EDIT-INT-15 a failed delete is reported and the film stays', async () => {
    const { user, dialog } = await openEditor()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    })
    await user.click(dialog.getByRole('button', { name: 'Delete' }))
    await user.click(dialog.getByRole('button', { name: 'Delete film' }))
    expect(await dialog.findByRole('alert')).toHaveTextContent("Couldn't save. Your browser storage may be full or blocked.")
    expect(screen.getByRole('heading', { level: 3, name: 'The Dark Knight' })).toBeInTheDocument()
  })
})

describe('genres and moods look different on the card', () => {
  it('EDIT-INT-16 film details (genre, country…) and your moods are separate, labelled lists', async () => {
    seed([tdk])
    render(<App />)
    await screen.findByRole('heading', { level: 3, name: 'The Dark Knight' })
    const c = within(card('The Dark Knight'))
    const details = within(c.getByRole('list', { name: 'Film details' }))
    const moods = within(c.getByRole('list', { name: 'Your moods' }))
    expect(details.getByText('Action')).toBeInTheDocument()
    expect(details.queryByText('Dark')).not.toBeInTheDocument()
    expect(moods.getByText('Dark')).toBeInTheDocument()
    expect(moods.queryByText('Action')).not.toBeInTheDocument()
  })
})
