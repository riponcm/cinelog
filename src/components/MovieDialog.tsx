import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useFilmSearch } from '../hooks/useFilmSearch'
import { splitList as splitOmdbList } from '../lib/format'
import { CANT_REMEMBER, LIMITS } from '../lib/validation'
import { placeholderPoster } from '../lib/placeholder'
import type { AddMovieResult } from '../services/addMovie'
import type { DeleteMovieResult, UpdateMovieResult } from '../services/editMovie'
import type { SearchResult } from '../services/omdb'
import type { Movie, MovieFormField, MovieFormInput, ValidationError, WatchLocation } from '../types/movie'
import { fieldErrorMessage, submitErrorMessage } from './addMovieMessages'
import { SearchIcon } from './icons'
import { dataChip } from './MovieCard'
import { Modal } from './Modal'
import { MoodPicker } from './MoodPicker'
import { PosterImage } from './PosterImage'
import { StarRating } from './StarRating'

type MovieDialogProps = {
  /** IMDb ids already in the watchlist (marked in search results). */
  existingIds: string[]
  onClose: () => void
} & (
  | { movie?: undefined; onAdd: (input: MovieFormInput) => Promise<AddMovieResult> }
  | {
      /** The film being edited — opens straight on the review with its saved values. */
      movie: Movie
      onSave: (input: MovieFormInput) => Promise<UpdateMovieResult>
      onDelete: () => Promise<DeleteMovieResult>
    }
)

const isAlone = (people: (string | number)[]) => people.length === 1 && String(people[0]) === '0'

/** The film as shown in the dialog, for a movie already in the list. */
const asResult = (m: Movie): SearchResult => ({ imdb_id: m.imdb_id, title: m.name, year: m.year, type: 'movie', poster: m.poster })

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const splitList = (text: string) => text.split(',')

const input =
  'rounded-sm border border-line-light bg-field px-3.5 py-[9px] font-body text-[0.86rem] leading-[normal] text-ink outline-none transition-all placeholder:text-ink-secondary focus:border-[rgba(196,148,58,0.32)] focus:shadow-[0_0_0_3px_rgba(196,148,58,0.06)] aria-[invalid=true]:border-[rgba(184,88,112,0.55)] disabled:opacity-40'
const labelText = 'mb-1.5 block text-[0.64rem] font-bold tracking-[0.13em] text-ink-soft uppercase'
const errorText = 'mt-1.5 text-[0.74rem] text-[#d87890]'
const pillButton =
  'cursor-pointer rounded-full border border-line-medium px-5 py-2 text-[0.8rem] font-semibold text-ink-secondary transition-all hover:border-line-light hover:text-ink'

interface FieldProps {
  label: string
  /** id of the control, so the label and error message can point at it. */
  id: string
  error?: string
  hint?: ReactNode
  children: ReactNode
}

/** A labelled control with its error message (or a hint) underneath. */
function Field({ label, id, error, hint, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className={labelText}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className={errorText}>
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-[0.72rem] text-ink-secondary">{hint}</p>
      )}
    </div>
  )
}

/** aria props tying a control to its error message. */
const describedBy = (id: string, error?: string) =>
  error ? { 'aria-invalid': true as const, 'aria-describedby': `${id}-error` } : { 'aria-invalid': false as const }

function ResultRow({ result, owned, onPick }: { result: SearchResult; owned: boolean; onPick: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onPick}
        disabled={owned}
        aria-label={`${result.title} (${result.year})`}
        className="group flex w-full cursor-pointer items-center gap-4 rounded-sm px-3 py-2.5 text-left transition-all hover:bg-white/[0.035] disabled:cursor-default disabled:opacity-50 disabled:hover:bg-transparent"
      >
        <PosterImage
          src={result.poster}
          fallback={placeholderPoster(52, 78, 'N/A', '0f1222', '4e5570')}
          alt=""
          className="h-[78px] w-[52px] shrink-0 rounded-[4px] border border-line-subtle bg-elevated object-cover"
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-[1.02rem] font-bold text-ink transition-all group-hover:text-gold-light group-disabled:text-ink">
            {result.title}
          </span>
          <span className="mt-0.5 block text-[0.76rem] text-ink-secondary">
            {result.year}
            {result.type === 'series' && ' · Series'}
          </span>
        </span>
        {owned ? (
          <span className="shrink-0 rounded-full border border-line-light px-2.5 py-0.5 text-[0.66rem] font-semibold text-ink-secondary">
            In your list
          </span>
        ) : (
          <span className="shrink-0 text-[0.72rem] font-semibold text-ink-secondary opacity-0 transition-all group-hover:text-gold group-hover:opacity-100">
            Select
          </span>
        )}
      </button>
    </li>
  )
}

/**
 * Add a film (search, then review) or edit one already in the list
 * (opens on the review, prefilled, with a Delete option).
 */
export function MovieDialog(props: MovieDialogProps) {
  const { existingIds, onClose } = props
  const editing = props.movie
  const ids = {
    search: useId(),
    film: useId(),
    rating: useId(),
    date: useId(),
    rewatch: useId(),
    withWhom: useId(),
    moods: useId(),
    notes: useId(),
    alone: useId(),
  }

  // Step 1: which film (fixed when editing)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<SearchResult | null>(editing ? asResult(editing) : null)
  // Step 2: the review — prefilled from the saved film when editing
  const [rating, setRating] = useState(editing?.personal_rating ? String(editing.personal_rating) : '')
  const [cantRemember, setCantRemember] = useState(editing?.watch_date === CANT_REMEMBER)
  const [watchDate, setWatchDate] = useState(editing && editing.watch_date !== CANT_REMEMBER ? editing.watch_date : '')
  const [rewatch, setRewatch] = useState(editing?.rewatch_count ? String(editing.rewatch_count) : '')
  const [location, setLocation] = useState<WatchLocation>(editing?.watch_location ?? 0)
  const [alone, setAlone] = useState(editing ? isAlone(editing.watched_with) : false)
  const [watchedWith, setWatchedWith] = useState(editing && !isAlone(editing.watched_with) ? editing.watched_with.join(', ') : '')
  const [moods, setMoods] = useState<string[]>(editing ? [...editing.mood_labels] : [])
  const [notes, setNotes] = useState(editing?.comments ?? '')
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const [errors, setErrors] = useState<Partial<Record<MovieFormField, ValidationError>>>({})
  const [submitError, setSubmitError] = useState<string>()
  const [pending, setPending] = useState(false)
  const submitting = useRef(false)

  const searchInput = useRef<HTMLInputElement>(null)
  const ratingInput = useRef<HTMLInputElement>(null)
  const search = useFilmSearch(selected ? '' : query)

  // Move focus to the first control of whichever step is showing.
  const step = selected ? 2 : 1
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false // on open, the Modal focuses the search field
      return
    }
    ;(step === 2 ? ratingInput : searchInput).current?.focus()
  }, [step])

  const message = (field: MovieFormField) => {
    const code = errors[field]
    return code && fieldErrorMessage(field, code)
  }
  const clearError = (field: MovieFormField) =>
    setErrors((current) => {
      if (!(field in current)) return current
      const next = { ...current }
      delete next[field]
      return next
    })

  function pick(result: SearchResult) {
    setSelected(result)
    clearError('imdb')
    setSubmitError(undefined)
  }

  async function submit() {
    if (submitting.current) return // ignore a second submit while saving
    submitting.current = true
    setPending(true)
    setSubmitError(undefined)

    const input: MovieFormInput = {
      imdb: selected?.imdb_id ?? '',
      personal_rating: rating,
      watch_date: cantRemember ? CANT_REMEMBER : watchDate,
      rewatch_count: rewatch,
      comments: notes,
      mood_labels: moods,
      watched_with: alone ? ['0'] : splitList(watchedWith),
      watch_location: location,
    }
    const result = props.movie ? await props.onSave(input) : await props.onAdd(input)

    submitting.current = false
    if (result.ok) return onClose()
    setPending(false)
    if (result.reason === 'invalid') setErrors(result.errors)
    else {
      setErrors({})
      setSubmitError(submitErrorMessage(result))
    }
  }

  async function confirmDelete() {
    if (!props.movie || submitting.current) return
    submitting.current = true
    setPending(true)
    setSubmitError(undefined)
    const result = await props.onDelete()
    submitting.current = false
    if (result.ok) return onClose()
    setPending(false)
    setConfirmingDelete(false)
    setSubmitError(submitErrorMessage(result))
  }

  const deleteButton = 'cursor-pointer rounded-full px-4 py-2 text-[0.8rem] font-semibold transition-all disabled:cursor-default disabled:opacity-60'
  const footer = confirmingDelete && editing ? (
    <>
      <p className="mr-auto self-center text-[0.84rem] text-ink">{`Delete "${editing.name}" from your watchlist?`}</p>
      <button type="button" onClick={() => setConfirmingDelete(false)} disabled={pending} className={pillButton}>
        Keep it
      </button>
      <button
        type="button"
        onClick={() => void confirmDelete()}
        disabled={pending}
        className={`${deleteButton} border border-[rgba(216,120,144,0.6)] bg-[rgba(184,88,112,0.22)] text-[#f0b4c2] hover:bg-[rgba(184,88,112,0.32)]`}
      >
        {pending ? 'Deleting...' : 'Delete film'}
      </button>
    </>
  ) : (
    <>
      {editing && (
        <button
          type="button"
          onClick={() => setConfirmingDelete(true)}
          className={`${deleteButton} mr-auto -ml-2 text-[#d87890] hover:bg-[rgba(184,88,112,0.1)]`}
        >
          Delete
        </button>
      )}
      <button type="button" onClick={onClose} className={pillButton}>
        Cancel
      </button>
      {selected && (
        <button
          type="submit"
          form="add-movie-form"
          disabled={pending}
          className="cursor-pointer rounded-full border border-[rgba(196,148,58,0.5)] bg-[linear-gradient(135deg,#c4943a,#b07030)] px-5 py-2 text-[0.8rem] font-bold text-[#0b0d18] transition-all hover:brightness-110 disabled:cursor-default disabled:opacity-60"
        >
          {editing ? (pending ? 'Saving...' : 'Save changes') : pending ? 'Adding...' : 'Add to watchlist'}
        </button>
      )}
    </>
  )

  const subtitle = (
    <>
      <span>{`Step ${step} of 2`}</span>
      <span className="font-medium"> · {step === 1 ? 'Find the film' : 'Your review'}</span>
    </>
  )

  return (
    <Modal
      title={editing ? 'Edit film' : 'Add a film'}
      subtitle={editing ? undefined : subtitle}
      width="max-w-[960px]"
      onClose={onClose}
      footer={footer}
    >
      {!selected ? (
        /* ---------------- Step 1: find the film ---------------- */
        <div>
          <label htmlFor={ids.search} className={labelText}>
            Find a film
          </label>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-secondary" size={17} />
            <input
              ref={searchInput}
              id={ids.search}
              data-autofocus
              type="text"
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title or paste an IMDb link"
              className={`${input} w-full py-3 pl-11 text-[0.95rem]`}
            />
          </div>
          <div
            className="mt-3 h-[min(420px,calc(100vh-380px))] min-h-[200px] overflow-y-auto rounded-sm border border-line-subtle bg-deep/40 p-1.5 max-phone:h-auto max-phone:max-h-[60vh]"
            aria-live="polite"
          >
            {search.kind === 'results' ? (
              <ul>
                {search.results.map((r) => (
                  <ResultRow key={r.imdb_id} result={r} owned={existingIds.includes(r.imdb_id)} onPick={() => pick(r)} />
                ))}
              </ul>
            ) : (
              <p className="flex h-full min-h-[120px] items-center justify-center px-6 text-center text-[0.82rem] text-ink-secondary">
                {search.kind === 'loading'
                  ? 'Searching...'
                  : search.kind === 'hint' || search.kind === 'message'
                    ? search.message
                    : 'Search by title, or paste a link from imdb.com.'}
              </p>
            )}
          </div>
        </div>
      ) : (
        /* ---------------- Step 2: the review ---------------- */
        <div className="grid grid-cols-[200px_1fr] gap-8 max-tablet:grid-cols-1 max-tablet:gap-6">
          {/* The film */}
          <div className="max-tablet:flex max-tablet:items-center max-tablet:gap-4">
            <PosterImage
              src={selected.poster}
              fallback={placeholderPoster(200, 300, selected.title)}
              alt=""
              className="aspect-[2/3] w-full rounded-md border border-line-subtle bg-elevated object-cover shadow-[0_12px_32px_rgba(0,0,0,0.45)] max-tablet:w-[72px]"
            />
            <div className="mt-3.5 max-tablet:mt-0 max-tablet:min-w-0 max-tablet:flex-1">
              <p id={ids.film} className="font-display text-[1.15rem] leading-snug font-bold text-ink">
                {selected.title}
              </p>
              <p className="mt-0.5 text-[0.78rem] text-ink-secondary">
                {selected.year}
                {selected.type === 'series' && ' · Series'}
                {editing && editing.runtime !== 'N/A' && ` · ${editing.runtime}`}
              </p>
              {message('imdb') && <p className={errorText}>{message('imdb')}</p>}
              {editing ? (
                <>
                  {splitOmdbList(editing.genre).length > 0 && (
                    <div className="mt-4">
                      <p className={labelText}>Genre · from IMDb</p>
                      <ul aria-label="Genres" className="flex flex-wrap gap-1">
                        {splitOmdbList(editing.genre).map((g) => (
                          <li key={g} className={dataChip}>
                            {g}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <a
                    href={editing.imdb_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-block text-[0.76rem] font-semibold text-ink-secondary underline decoration-line-medium underline-offset-4 transition-all hover:text-gold hover:decoration-gold"
                  >
                    View on IMDb
                  </a>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="mt-3 cursor-pointer rounded-full border border-line-medium px-3.5 py-1.5 text-[0.72rem] font-semibold text-ink-secondary transition-all hover:text-gold"
                >
                  Change film
                </button>
              )}
            </div>
          </div>

          {/* The review */}
          <form
            id="add-movie-form"
            noValidate
            aria-labelledby={ids.film}
            onSubmit={(e) => {
              e.preventDefault()
              void submit()
            }}
            className="flex min-w-0 flex-col gap-5"
          >
            {submitError && (
              <div
                role="alert"
                className="rounded-sm border border-[rgba(184,88,112,0.35)] bg-[rgba(184,88,112,0.08)] px-3.5 py-2.5 text-[0.8rem] text-[#e0a0b0]"
              >
                {submitError}
              </div>
            )}

            <Field label="Your rating" id={ids.rating} error={message('personal_rating')} hint="0 to 10. Leave blank to skip.">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <input
                    ref={ratingInput}
                    id={ids.rating}
                    data-autofocus={editing ? true : undefined}
                    type="text"
                    inputMode="decimal"
                    value={rating}
                    onChange={(e) => {
                      setRating(e.target.value)
                      clearError('personal_rating')
                    }}
                    className={`${input} w-[72px] text-center font-mono`}
                    {...describedBy(ids.rating, message('personal_rating'))}
                  />
                  <span className="text-[0.8rem] whitespace-nowrap text-ink-secondary">/ 10</span>
                </div>
                <StarRating
                  value={rating}
                  onChange={(v) => {
                    setRating(v)
                    clearError('personal_rating')
                  }}
                />
              </div>
            </Field>

            <div className="grid grid-cols-[1.25fr_1fr_auto] gap-4 max-phone:grid-cols-1">
              <Field label="Watched on" id={ids.date} error={message('watch_date')}>
                <input
                  id={ids.date}
                  type="date"
                  max={today()}
                  value={watchDate}
                  disabled={cantRemember}
                  onChange={(e) => {
                    setWatchDate(e.target.value)
                    clearError('watch_date')
                  }}
                  className={`${input} w-full [color-scheme:dark]`}
                  {...describedBy(ids.date, message('watch_date'))}
                />
                <label className="mt-2 flex cursor-pointer items-center gap-2 text-[0.76rem] text-ink-secondary">
                  <input
                    type="checkbox"
                    checked={cantRemember}
                    onChange={(e) => {
                      setCantRemember(e.target.checked)
                      clearError('watch_date')
                    }}
                    className="size-3.5 accent-gold"
                  />
                  Can't remember
                </label>
              </Field>

              <Field label="Times rewatched" id={ids.rewatch} error={message('rewatch_count')} hint="After the first viewing.">
                <input
                  id={ids.rewatch}
                  type="text"
                  inputMode="numeric"
                  value={rewatch}
                  placeholder="0"
                  onChange={(e) => {
                    setRewatch(e.target.value)
                    clearError('rewatch_count')
                  }}
                  className={`${input} w-full font-mono`}
                  {...describedBy(ids.rewatch, message('rewatch_count'))}
                />
              </Field>

              <fieldset>
                <legend className={labelText}>Where</legend>
                <div className="inline-flex rounded-full border border-line-light bg-field p-0.5">
                  {(['Home', 'Cinema'] as const).map((label, value) => (
                    <label
                      key={label}
                      className={`cursor-pointer rounded-full px-4 py-[7px] text-[0.78rem] font-semibold transition-all has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[rgba(196,148,58,0.4)] ${
                        location === value ? 'bg-[rgba(196,148,58,0.14)] text-gold' : 'text-ink-secondary hover:text-ink'
                      }`}
                    >
                      <input
                        type="radio"
                        name="watch_location"
                        value={value}
                        checked={location === value}
                        onChange={() => setLocation(value as WatchLocation)}
                        className="sr-only"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>

            <div className="grid grid-cols-2 gap-4 max-phone:grid-cols-1">
              <Field label="Watched with" id={ids.withWhom}>
                <input
                  id={ids.withWhom}
                  type="text"
                  value={watchedWith}
                  disabled={alone}
                  placeholder="Separate names with commas"
                  onChange={(e) => setWatchedWith(e.target.value)}
                  className={`${input} w-full`}
                />
                <label htmlFor={ids.alone} className="mt-2 flex cursor-pointer items-center gap-2 text-[0.76rem] text-ink-secondary">
                  <input
                    id={ids.alone}
                    type="checkbox"
                    checked={alone}
                    onChange={(e) => setAlone(e.target.checked)}
                    className="size-3.5 accent-gold"
                  />
                  Watched alone
                </label>
              </Field>
              <Field label="Moods" id={ids.moods} error={message('mood_labels')} hint="How did it feel? Up to 5.">
                <MoodPicker
                  id={ids.moods}
                  value={moods}
                  onChange={(next) => {
                    setMoods(next)
                    clearError('mood_labels')
                  }}
                  errorId={message('mood_labels') ? `${ids.moods}-error` : undefined}
                />
              </Field>
            </div>

            <Field
              label="Notes"
              id={ids.notes}
              error={message('comments')}
              hint={`${[...notes.trim()].length} / ${LIMITS.commentMaxChars}`}
            >
              <textarea
                id={ids.notes}
                rows={3}
                value={notes}
                onChange={(e) => {
                  setNotes(e.target.value)
                  clearError('comments')
                }}
                className={`${input} w-full resize-none`}
                {...describedBy(ids.notes, message('comments'))}
              />
            </Field>
          </form>
        </div>
      )}
    </Modal>
  )
}
