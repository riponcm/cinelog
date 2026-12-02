/**
 * Integration tests for adding a film (INT-*).
 *
 * The whole <App /> is rendered with its real hooks, services and jsdom's
 * localStorage. Only the network is mocked: MSW answers OMDb requests at the
 * fetch level (see src/test/omdbServer.ts), so the code under test is the same
 * code that runs in the browser.
 */
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { STORAGE_KEY } from '../services/storage'
import { lookupAnswers, lookups, networkDown, omdbAnswers, requests, resetOmdb, searches, server } from '../test/omdbServer'

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
beforeEach(() => vi.stubEnv('VITE_OMDB_API_KEY', 'test-key'))
afterEach(() => {
  resetOmdb()
  window.localStorage.clear()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})
afterAll(() => server.close())

const saved = () => JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{"entries":[]}').entries as { imdb_id: string; personal_rating: number }[]

function seed(entries: object[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, entries }))
}

/** Render the app, wait for it to load and open the "Add a film" dialog. */
async function openDialog() {
  const user = userEvent.setup()
  render(<App />)
  await user.click(await screen.findByRole('button', { name: 'Add film' }))
  const dialog = await screen.findByRole('dialog', { name: 'Add a film' })
  return { user, dialog: within(dialog), dialogEl: dialog }
}

/** Search for `query` and pick the result called `title`. */
async function pickFilm(user: ReturnType<typeof userEvent.setup>, dialog: ReturnType<typeof within>, query: string, title: RegExp) {
  await user.type(dialog.getByLabelText('Find a film'), query)
  await user.click(await dialog.findByRole('button', { name: title }))
}

const listedTitles = () => screen.queryAllByRole('heading', { level: 3 }).map((h) => h.textContent)

describe('opening and closing', () => {
  it('INT-1 the "Add film" button opens the dialog with the search field focused', async () => {
    const { dialog } = await openDialog()
    expect(dialog.getByLabelText('Find a film')).toHaveFocus()
  })

  it('INT-2 Cancel, the close button and Escape all close it without saving', async () => {
    const { user, dialog } = await openDialog()
    await user.click(dialog.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add film' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add film' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('INT-3 reopening starts again from the search step with an empty form', async () => {
    const { user, dialog } = await openDialog()
    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    await user.type(dialog.getByLabelText('Your rating'), '7')
    await user.click(dialog.getByRole('button', { name: 'Cancel' }))

    await user.click(screen.getByRole('button', { name: 'Add film' }))
    const reopened = within(screen.getByRole('dialog'))
    expect(reopened.getByLabelText('Find a film')).toHaveValue('')
    expect(reopened.queryByLabelText('Your rating')).not.toBeInTheDocument()
    await pickFilm(user, reopened, 'dark knight', /The Dark Knight \(2008\)/)
    expect(reopened.getByLabelText('Your rating')).toHaveValue('')
  })
})

describe('searching', () => {
  it('INT-4 shows matching films with their posters, leaving out games', async () => {
    const { user, dialog } = await openDialog()
    await user.type(dialog.getByLabelText('Find a film'), 'dark knight')
    const first = await dialog.findByRole('button', { name: /The Dark Knight \(2008\)/ })
    // The poster is decorative (alt=""): the button is already named after the film.
    expect(first.querySelector('img')).toHaveAttribute('src', 'https://img.example/the-dark-knight.jpg')
    expect(dialog.getByRole('button', { name: /The Dark Knight Rises \(2012\)/ })).toBeInTheDocument()
    expect(dialog.queryByRole('button', { name: /Game/ })).not.toBeInTheDocument()
  })

  it('INT-5 one character is not searched; a hint is shown instead', async () => {
    const { user, dialog } = await openDialog()
    await user.type(dialog.getByLabelText('Find a film'), 'd')
    expect(await dialog.findByText('Type at least 2 characters to search.')).toBeInTheDocument()
    expect(searches()).toEqual([])
  })

  it('INT-6 waits for typing to pause before searching', async () => {
    const { user, dialog } = await openDialog()
    await user.type(dialog.getByLabelText('Find a film'), 'dark knight')
    await dialog.findByRole('button', { name: /The Dark Knight \(2008\)/ })
    expect(searches()).toEqual(['dark knight'])
  })

  it('INT-7 says when nothing matches', async () => {
    const { user, dialog } = await openDialog()
    await user.type(dialog.getByLabelText('Find a film'), 'zzzz')
    expect(await dialog.findByText('No films match "zzzz".')).toBeInTheDocument()
  })

  it('INT-8 asks for a more specific title when there are too many matches', async () => {
    const { user, dialog } = await openDialog()
    await user.type(dialog.getByLabelText('Find a film'), 'the')
    expect(await dialog.findByText('Too many matches. Try a more specific title.')).toBeInTheDocument()
  })

  it('INT-9 explains when OMDb cannot be reached', async () => {
    const { user, dialog } = await openDialog()
    networkDown()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    await user.type(dialog.getByLabelText('Find a film'), 'dark knight')
    expect(await dialog.findByText("Couldn't reach OMDb. Check your connection and try again.")).toBeInTheDocument()
  })

  it('INT-33 an invalid or inactive API key is explained, not reported as a network problem', async () => {
    omdbAnswers({ Response: 'False', Error: 'Invalid API key!' })
    const { user, dialog } = await openDialog()
    await user.type(dialog.getByLabelText('Find a film'), 'dark knight')
    expect(
      await dialog.findByText('OMDb rejected the API key. Check that it is correct and has been activated.'),
    ).toBeInTheDocument()

    await user.clear(dialog.getByLabelText('Find a film'))
    await user.paste('tt0468569') // the pasted-link path explains it the same way
    expect(
      await dialog.findByText('OMDb rejected the API key. Check that it is correct and has been activated.'),
    ).toBeInTheDocument()
  })

  it('INT-34 the daily request limit is explained', async () => {
    omdbAnswers({ Response: 'False', Error: 'Request limit reached!' })
    const { user, dialog } = await openDialog()
    await user.type(dialog.getByLabelText('Find a film'), 'dark knight')
    expect(await dialog.findByText("OMDb's daily request limit has been reached. Try again tomorrow.")).toBeInTheDocument()
  })

  it('INT-10 a pasted IMDb link finds that film directly', async () => {
    const { user, dialog } = await openDialog()
    await user.click(dialog.getByLabelText('Find a film'))
    await user.paste('https://www.imdb.com/title/tt0468569/?ref_=nv')
    expect(await dialog.findByRole('button', { name: /The Dark Knight \(2008\)/ })).toBeInTheDocument()
    expect(lookups()).toEqual(['tt0468569'])
    expect(searches()).toEqual([])
  })

  it('INT-11 films already in the watchlist are marked and cannot be picked', async () => {
    seed([{ id: 1, imdb_id: 'tt0468569' }])
    const { user, dialog } = await openDialog()
    await user.type(dialog.getByLabelText('Find a film'), 'dark knight')
    const owned = await dialog.findByRole('button', { name: /The Dark Knight \(2008\)/ })
    expect(owned).toBeDisabled()
    expect(within(owned).getByText('In your list')).toBeInTheDocument()
  })
})

describe('rating', () => {
  it('INT-12 clicking a star fills in the number, and typing a number fills the stars', async () => {
    const { user, dialog } = await openDialog()
    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    await user.click(dialog.getByRole('button', { name: 'Rate 8 out of 10' }))
    expect(dialog.getByLabelText('Your rating')).toHaveValue('8')

    await user.clear(dialog.getByLabelText('Your rating'))
    await user.type(dialog.getByLabelText('Your rating'), '6.5')
    expect(dialog.getByRole('button', { name: 'Rate 6 out of 10' })).toHaveAttribute('aria-pressed', 'true')
    expect(dialog.getByRole('button', { name: 'Rate 7 out of 10' })).toHaveAttribute('aria-pressed', 'false')
  })
})

describe('adding', () => {
  it('INT-13 search → pick → rate → save: the film appears in the list and is stored', async () => {
    const { user, dialog } = await openDialog()
    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    expect(dialog.getByText('The Dark Knight')).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Rate 9 out of 10' }))
    await user.type(dialog.getByLabelText('Notes'), 'Why so serious?')
    await user.click(dialog.getByRole('button', { name: 'Add to watchlist' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(listedTitles()).toEqual(['The Dark Knight'])
    expect(screen.getByText(/Films Watched/)).toHaveTextContent('1 Films Watched')
    expect(saved()).toEqual([expect.objectContaining({ imdb_id: 'tt0468569', personal_rating: 9, comments: 'Why so serious?' })])
  })

  it('INT-14 the new film survives a reload (read back from storage)', async () => {
    const { user, dialog } = await openDialog()
    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    await user.click(dialog.getByRole('button', { name: 'Add to watchlist' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    document.body.innerHTML = ''
    render(<App />)
    await waitFor(() => expect(listedTitles()).toEqual(['The Dark Knight']))
  })

  it('INT-15 "Can\'t remember" stores that instead of a date', async () => {
    const { user, dialog } = await openDialog()
    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    await user.click(dialog.getByLabelText("Can't remember"))
    expect(dialog.getByLabelText('Watched on')).toBeDisabled()
    await user.click(dialog.getByRole('button', { name: 'Add to watchlist' }))
    await waitFor(() => expect(saved()[0]).toMatchObject({ watch_date: "Can't remember" }))
  })

  it('INT-16 a double click adds the film only once', async () => {
    const { user, dialog } = await openDialog()
    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    const submit = dialog.getByRole('button', { name: 'Add to watchlist' })
    await user.dblClick(submit)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(saved()).toHaveLength(1)
  })
})

describe('mistakes in the form', () => {
  it('INT-17 shows each problem next to its field, sends nothing and keeps the dialog open', async () => {
    const { user, dialog } = await openDialog()
    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    const before = lookups().length
    await user.type(dialog.getByLabelText('Your rating'), '11')
    await user.type(dialog.getByLabelText('Times rewatched'), '1.5')
    await user.click(dialog.getByRole('button', { name: 'Add to watchlist' }))

    expect(dialog.getByLabelText('Your rating')).toHaveAccessibleDescription('Rating must be between 0 and 10.')
    expect(dialog.getByLabelText('Your rating')).toHaveAttribute('aria-invalid', 'true')
    expect(dialog.getByLabelText('Times rewatched')).toHaveAccessibleDescription('Enter a whole number.')
    expect(lookups().length).toBe(before)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('INT-18 the review form only appears once a film is picked, with the rating focused', async () => {
    const { user, dialog } = await openDialog()
    expect(dialog.getByText('Step 1 of 2')).toBeInTheDocument()
    expect(dialog.queryByLabelText('Your rating')).not.toBeInTheDocument()
    expect(dialog.queryByRole('button', { name: 'Add to watchlist' })).not.toBeInTheDocument()

    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    expect(dialog.getByText('Step 2 of 2')).toBeInTheDocument()
    expect(dialog.queryByLabelText('Find a film')).not.toBeInTheDocument()
    expect(dialog.getByLabelText('Your rating')).toHaveFocus()
    expect(dialog.getByRole('button', { name: 'Add to watchlist' })).toBeInTheDocument()
  })

  it('INT-19 an error clears once the field is corrected and saved', async () => {
    const { user, dialog } = await openDialog()
    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    await user.type(dialog.getByLabelText('Your rating'), '11')
    await user.click(dialog.getByRole('button', { name: 'Add to watchlist' }))
    await user.clear(dialog.getByLabelText('Your rating'))
    await user.type(dialog.getByLabelText('Your rating'), '10')
    await user.click(dialog.getByRole('button', { name: 'Add to watchlist' }))
    await waitFor(() => expect(saved()[0]).toMatchObject({ personal_rating: 10 }))
  })
})

describe('when saving fails', () => {
  it('INT-20 OMDb no longer knows the film → message, form kept, nothing saved', async () => {
    const { user, dialog } = await openDialog()
    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    await user.click(dialog.getByRole('button', { name: 'Rate 9 out of 10' }))
    lookupAnswers({ Response: 'False', Error: 'Error getting data.' })
    await user.click(dialog.getByRole('button', { name: 'Add to watchlist' }))

    expect(await dialog.findByRole('alert')).toHaveTextContent("OMDb couldn't find this film.")
    expect(dialog.getByLabelText('Your rating')).toHaveValue('9')
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('INT-21 OMDb refuses (e.g. daily limit) → its reason is shown, nothing saved', async () => {
    const { user, dialog } = await openDialog()
    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    lookupAnswers({ Response: 'False', Error: 'Request limit reached!' })
    await user.click(dialog.getByRole('button', { name: 'Add to watchlist' }))
    expect(await dialog.findByRole('alert')).toHaveTextContent("Couldn't check this film with OMDb: Request limit reached!")
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('INT-22 the browser storage is full → message, list unchanged', async () => {
    const { user, dialog } = await openDialog()
    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    })
    await user.click(dialog.getByRole('button', { name: 'Add to watchlist' }))
    expect(await dialog.findByRole('alert')).toHaveTextContent("Couldn't save. Your browser storage may be full or blocked.")
    expect(listedTitles()).toEqual([])
  })

  it('INT-23 the save button is disabled while saving and re-enabled after a failure', async () => {
    const { user, dialog } = await openDialog()
    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    lookupAnswers({ Response: 'False', Error: 'Error getting data.' })
    const submit = dialog.getByRole('button', { name: 'Add to watchlist' })
    act(() => submit.click())
    expect(dialog.getByRole('button', { name: 'Adding...' })).toBeDisabled()
    await dialog.findByRole('alert')
    expect(dialog.getByRole('button', { name: 'Add to watchlist' })).toBeEnabled()
  })

  it('INT-24 two submits in the same instant send only one lookup', async () => {
    const { user, dialog, dialogEl } = await openDialog()
    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    const before = lookups().length
    const form = dialogEl.querySelector('form')!
    // Both submits happen before React can re-render the button as disabled.
    act(() => {
      form.requestSubmit()
      form.requestSubmit()
    })
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(lookups().length - before).toBe(1)
    expect(saved()).toHaveLength(1)
  })

  it('INT-25 trying again hides the previous error while saving', async () => {
    const { user, dialog } = await openDialog()
    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    lookupAnswers({ Response: 'False', Error: 'Error getting data.' })
    await user.click(dialog.getByRole('button', { name: 'Add to watchlist' }))
    await dialog.findByRole('alert')

    act(() => dialog.getByRole('button', { name: 'Add to watchlist' }).click())
    expect(dialog.getByRole('button', { name: 'Adding...' })).toBeDisabled()
    expect(dialog.queryByRole('alert')).not.toBeInTheDocument()
    await dialog.findByRole('alert') // the lookup still fails, so the message comes back
  })
})

describe('every field reaches storage', () => {
  it('INT-26 date, place, companions and moods are all saved as entered', async () => {
    const { user, dialog } = await openDialog()
    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    await user.type(dialog.getByLabelText('Watched on'), '2025-01-10')
    await user.click(dialog.getByLabelText('Cinema'))
    await user.type(dialog.getByLabelText('Times rewatched'), '2')
    await user.type(dialog.getByLabelText('Watched with'), 'Nabil, Saiful')
    await user.click(dialog.getByLabelText('Moods'))
    const moods = within(dialog.getByRole('group', { name: 'Mood options' }))
    await user.click(moods.getByRole('button', { name: 'Dark' }))
    await user.click(moods.getByRole('button', { name: 'Epic' }))
    await user.type(moods.getByLabelText('Add your own mood'), 'Nostalgic{Enter}')
    await user.click(dialog.getByRole('button', { name: 'Add to watchlist' }))

    await waitFor(() =>
      expect(saved()[0]).toMatchObject({
        watch_date: '2025-01-10',
        watch_location: 1,
        rewatch_count: 2,
        watched_with: ['Nabil', 'Saiful'],
        mood_labels: ['Dark', 'Epic', 'Nostalgic'],
      }),
    )
  })

  it('INT-27 Escape closes the mood panel but not the dialog', async () => {
    const { user, dialog } = await openDialog()
    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    await user.click(dialog.getByLabelText('Moods'))
    expect(dialog.getByRole('group', { name: 'Mood options' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(dialog.queryByRole('group', { name: 'Mood options' })).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Add a film' })).toBeInTheDocument()
  })

  it('INT-35 Enter in the custom mood box adds the mood without submitting the form', async () => {
    const { user, dialog } = await openDialog()
    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    const before = lookups().length
    await user.click(dialog.getByLabelText('Moods'))
    await user.type(dialog.getByLabelText('Add your own mood'), 'Cozy{Enter}')
    expect(lookups().length).toBe(before) // nothing was submitted
    expect(screen.getByRole('dialog', { name: 'Add a film' })).toBeInTheDocument()
    expect(dialog.getByRole('button', { name: 'Remove Cozy' })).toBeInTheDocument()
  })
})

describe('more search paths', () => {
  it('INT-28 "Change film" goes back to the results and keeps what was written', async () => {
    const { user, dialog } = await openDialog()
    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    await user.click(dialog.getByRole('button', { name: 'Rate 8 out of 10' }))
    await user.click(dialog.getByRole('button', { name: 'Change film' }))
    expect(dialog.getByLabelText('Find a film')).toHaveValue('dark knight')
    await user.click(await dialog.findByRole('button', { name: /The Dark Knight Rises \(2012\)/ }))
    expect(dialog.getByText('The Dark Knight Rises')).toBeInTheDocument()
    expect(dialog.getByLabelText('Your rating')).toHaveValue('8')
  })

  it('INT-32 another tab adds the same film meanwhile → the duplicate is reported on the film', async () => {
    const { user, dialog } = await openDialog()
    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    seed([{ id: 1, imdb_id: 'tt0468569' }]) // saved from another tab while the dialog is open
    await user.click(dialog.getByRole('button', { name: 'Add to watchlist' }))
    expect(await dialog.findByText('This film is already in your watchlist.')).toBeInTheDocument()
    expect(saved()).toHaveLength(1)
  })

  it('INT-29 a pasted IMDb ID that does not exist says so', async () => {
    const { user, dialog } = await openDialog()
    await user.click(dialog.getByLabelText('Find a film'))
    await user.paste('tt9999999')
    expect(await dialog.findByText('No film has that IMDb ID.')).toBeInTheDocument()
  })

  it('INT-30 without an API key, title search explains itself and a pasted link still works', async () => {
    vi.stubEnv('VITE_OMDB_API_KEY', '')
    const { user, dialog } = await openDialog()
    await user.type(dialog.getByLabelText('Find a film'), 'dark knight')
    expect(await dialog.findByText('Searching needs an OMDb API key. Paste an IMDb link instead.')).toBeInTheDocument()
    await user.clear(dialog.getByLabelText('Find a film'))
    await user.paste('tt0468569')
    expect(await dialog.findByRole('button', { name: /\(2024\)/ })).toBeInTheDocument() // demo details
    expect(requests).toEqual([])
  })
})

describe('keyboard', () => {
  it('INT-31 Tab and Shift+Tab stay inside the dialog', async () => {
    const { user, dialog } = await openDialog()
    await pickFilm(user, dialog, 'dark knight', /The Dark Knight \(2008\)/)
    const close = dialog.getByRole('button', { name: 'Close' })
    const save = dialog.getByRole('button', { name: 'Add to watchlist' })
    save.focus()
    await user.tab()
    expect(close).toHaveFocus()
    await user.tab({ shift: true })
    expect(save).toHaveFocus()
  })
})

