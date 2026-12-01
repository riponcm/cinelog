import { useId, type ChangeEvent } from 'react'
import type { FilterOptions } from '../lib/movies'
import type { MovieFilters, SortKey } from '../types/movie'
import { SearchIcon } from './icons'

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'recent', label: 'Recently Watched' },
  { value: 'imdb_desc', label: 'IMDb Rating ↓' },
  { value: 'imdb_asc', label: 'IMDb Rating ↑' },
  { value: 'personal_desc', label: 'My Rating ↓' },
  { value: 'personal_asc', label: 'My Rating ↑' },
  { value: 'year_desc', label: 'Year ↓' },
  { value: 'year_asc', label: 'Year ↑' },
  { value: 'name_asc', label: 'Name A–Z' },
]

const focusRing = 'focus:border-[rgba(196,148,58,0.32)] focus:shadow-[0_0_0_3px_rgba(196,148,58,0.06)]'

interface SelectProps {
  label: string
  value: string
  onChange: (value: string) => void
  children: React.ReactNode
}

function FilterSelect({ label, value, onChange, children }: SelectProps) {
  const id = useId()
  return (
    <div className="flex flex-col gap-[5px]">
      <label htmlFor={id} className="pl-1 text-[0.6rem] font-bold tracking-[0.13em] text-ink-muted uppercase">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e: ChangeEvent<HTMLSelectElement>) => onChange(e.target.value)}
        className={`bg-select-chevron min-w-[132px] cursor-pointer appearance-none rounded-sm border border-line-light bg-field bg-position-[right_12px_center] bg-no-repeat py-[9px] pr-8 pl-3.5 font-body leading-[normal] text-[0.8rem] text-ink outline-none transition-all max-tablet:min-w-0 max-tablet:flex-1 ${focusRing}`}
      >
        {children}
      </select>
    </div>
  )
}

interface ControlsProps {
  search: string
  filters: MovieFilters
  sort: SortKey
  options: FilterOptions
  onSearchChange: (search: string) => void
  onFilterChange: (change: Partial<MovieFilters>) => void
  onSortChange: (sort: SortKey) => void
}

export function Controls({ search, filters, sort, options, onSearchChange, onFilterChange, onSortChange }: ControlsProps) {
  return (
    <section className="sticky top-18 z-90 border-y border-line-subtle bg-[rgba(6,7,13,0.92)] backdrop-blur-[20px]">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-end gap-5 px-10 py-3.5 max-tablet:px-6 max-tablet:py-3">
        <div className="group relative max-w-[280px] min-w-[220px] flex-1 max-tablet:max-w-full max-tablet:basis-full">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-muted transition-all group-focus-within:text-gold" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search movies..."
            autoComplete="off"
            aria-label="Search movies"
            className={`w-full rounded-full border border-line-light bg-field py-2.5 pr-4 pl-[42px] font-body leading-[normal] text-[0.84rem] font-normal text-ink outline-none transition-all placeholder:text-ink-muted ${focusRing}`}
          />
        </div>

        <div className="flex flex-wrap gap-2.5 max-tablet:basis-full">
          <FilterSelect label="Sort" value={sort} onChange={(v) => onSortChange(v as SortKey)}>
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect label="Genre" value={filters.genre} onChange={(genre) => onFilterChange({ genre })}>
            <option value="all">All Genres</option>
            {options.genres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect label="Country" value={filters.country} onChange={(country) => onFilterChange({ country })}>
            <option value="all">All Countries</option>
            {options.countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect label="Year" value={filters.year} onChange={(year) => onFilterChange({ year })}>
            <option value="all">All Years</option>
            {options.years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </FilterSelect>
        </div>
      </div>
    </section>
  )
}
