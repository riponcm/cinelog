/**
 * Shared helpers for the Puppeteer E2E tests.
 *
 * Each test gets its own browser context (fresh localStorage). OMDb requests
 * are intercepted in the browser and answered with fixtures, so the tests need
 * no network and never use a real API key.
 */
import { mkdirSync } from 'node:fs'
import puppeteer, { type Browser, type ElementHandle, type Page, type Viewport } from 'puppeteer'
import { inject } from 'vitest'

export const DESKTOP: Viewport = { width: 1440, height: 900 }
export const LAPTOP_SMALL: Viewport = { width: 1366, height: 768 }
export const LAPTOP_13: Viewport = { width: 1280, height: 800 }
export const PHONE: Viewport = { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }

const poster = (title: string, top: string) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450"><rect width="300" height="450" fill="${top}"/><text x="150" y="400" font-family="Georgia" font-size="24" fill="#e4e7f2" text-anchor="middle">${title}</text></svg>`,
  )

/** The OMDb catalogue the stub knows about. */
export const FILMS: Record<string, Record<string, string>> = {
  tt0468569: { Title: 'The Dark Knight', Year: '2008', Type: 'movie', Poster: poster('The Dark Knight', '#1b2a44'), Runtime: '152 min', Genre: 'Action, Crime, Drama', Country: 'United States', Language: 'English', imdbRating: '9.0' },
  tt1345836: { Title: 'The Dark Knight Rises', Year: '2012', Type: 'movie', Poster: poster('Rises', '#3a2a12'), Runtime: '164 min', Genre: 'Action, Drama', imdbRating: '8.4' },
  tt0111161: { Title: 'The Shawshank Redemption', Year: '1994', Type: 'movie', Poster: poster('Shawshank', '#2a1a12'), Runtime: '142 min', Genre: 'Drama', imdbRating: '9.3' },
}

export interface OmdbStub {
  /** Every OMDb request answers with this body instead (e.g. an error). */
  answerAll?: Record<string, string>
}

export interface RequestLog {
  lookups: string[]
  searches: string[]
}

function omdbAnswer(url: URL, stub: OmdbStub) {
  if (stub.answerAll) return stub.answerAll
  const id = url.searchParams.get('i')
  const query = url.searchParams.get('s')
  if (id) return FILMS[id] ? { Response: 'True', imdbID: id, ...FILMS[id] } : { Response: 'False', Error: 'Error getting data.' }
  const hits = Object.entries(FILMS)
    .filter(([, f]) => f.Title.toLowerCase().includes((query ?? '').toLowerCase()))
    .map(([imdbID, f]) => ({ imdbID, Title: f.Title, Year: f.Year, Type: f.Type, Poster: f.Poster }))
  return hits.length ? { Response: 'True', Search: hits } : { Response: 'False', Error: 'Movie not found!' }
}

let browser: Browser | undefined

/** One Chrome per test file. */
export async function launchBrowser(): Promise<Browser> {
  browser = await puppeteer.launch({ args: ['--no-sandbox'] })
  return browser
}

export async function closeBrowser() {
  await browser?.close()
  browser = undefined
}

export interface OpenOptions {
  viewport?: Viewport
  /** Entries saved in localStorage before the app loads. */
  entries?: object[]
  omdb?: OmdbStub
}

/** Open the app in a fresh context and wait until it has finished loading. */
export async function openApp({ viewport = DESKTOP, entries, omdb = {} }: OpenOptions = {}) {
  if (!browser) throw new Error('launchBrowser() first')
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  await page.setViewport(viewport)

  const log: RequestLog = { lookups: [], searches: [] }
  await page.setRequestInterception(true)
  page.on('request', (req) => {
    const url = new URL(req.url())
    if (url.hostname !== 'www.omdbapi.com') return void req.continue()
    if (url.searchParams.has('i')) log.lookups.push(url.searchParams.get('i')!)
    if (url.searchParams.has('s')) log.searches.push(url.searchParams.get('s')!)
    void req.respond({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify(omdbAnswer(url, omdb)),
    })
  })

  const baseUrl = inject('baseUrl')
  await page.goto(baseUrl)
  if (entries) {
    await page.evaluate((e) => localStorage.setItem('filmlog:movies', JSON.stringify({ version: 1, entries: e })), entries)
    await page.reload()
  }
  await waitForApp(page)
  return { page, log, context }
}

/** Wait until the loading overlay has faded out. */
export async function waitForApp(page: Page) {
  await page.waitForFunction(() => document.querySelector('[role=status]')?.classList.contains('invisible'))
}

/** Puppeteer selector for an element by role and accessible name (like Testing Library). */
export const aria = (name: string, role = 'button') => `::-p-aria([name="${name}"][role="${role}"])`

export async function click(page: Page, name: string, role = 'button') {
  await page.locator(aria(name, role)).click()
}

/**
 * The form control whose <label> reads `label` (as written in the markup).
 *
 * Not found through the accessibility tree on purpose: Chrome applies the
 * labels' CSS `text-transform: uppercase` to accessible names ("YOUR RATING"),
 * while the markup — and jsdom — say "Your rating".
 */
export async function field(page: Page, label: string): Promise<ElementHandle<HTMLElement>> {
  const handle = await page.waitForFunction(
    (text) => {
      const l = [...document.querySelectorAll('label')].find((el) => el.textContent?.trim() === text)
      return l?.htmlFor ? document.getElementById(l.htmlFor) : null
    },
    {},
    label,
  )
  return handle as ElementHandle<HTMLElement>
}

/** Replace the text in the field labelled `label`. */
export async function typeInto(page: Page, label: string, text: string) {
  const input = await field(page, label)
  await input.click({ count: 3 })
  await page.keyboard.press('Backspace')
  await input.type(text)
}

/** Open the add dialog, search for `query` and pick the result named `result`. */
export async function pickFilm(page: Page, query: string, result: string) {
  await click(page, 'Add film')
  await field(page, 'Find a film')
  await page.keyboard.type(query)
  await click(page, result)
  await field(page, 'Your rating')
}

export const savedEntries = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('filmlog:movies') ?? '{"entries":[]}').entries as Record<string, unknown>[])

export const dialogIsOpen = (page: Page) => page.evaluate(() => document.querySelector('[role=dialog]') !== null)

/** Where the dialog sits on screen and whether its overlay has to scroll. */
export const dialogFit = (page: Page) =>
  page.evaluate(async () => {
    // The web fonts swap in when they arrive; measure the final layout, not the fallback one.
    await document.fonts.ready
    const dialog = document.querySelector('[role=dialog]')!
    const overlay = dialog.parentElement!
    return {
      bottom: Math.round(dialog.getBoundingClientRect().bottom),
      viewport: window.innerHeight,
      scrolls: overlay.scrollHeight > overlay.clientHeight,
    }
  })

/**
 * WCAG contrast ratio of every visible piece of text inside `selector`.
 * Text on a gradient background cannot be measured this way; it is returned
 * separately in `skipped` so the test can decide what to do with it.
 */
export const textContrast = (page: Page, selector: string) =>
  page.evaluate((sel) => {
    const parse = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number)
    const lum = ([r, g, b]: number[]) => {
      const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
    }
    const background = (el: Element | null): number[] | 'gradient' => {
      for (let e = el; e; e = e.parentElement) {
        const cs = getComputedStyle(e)
        if (cs.backgroundImage.includes('gradient')) return 'gradient'
        const c = parse(cs.backgroundColor)
        if (c.length === 3 || (c.length === 4 && c[3] > 0.5)) return c.slice(0, 3)
      }
      return [15, 18, 34]
    }
    const measured: { text: string; ratio: number }[] = []
    const skipped: string[] = []
    const root = document.querySelector(sel)!
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.textContent!.trim()
      const el = n.parentElement!
      const cs = getComputedStyle(el)
      if (!text || cs.visibility === 'hidden' || el.closest('.sr-only') || el.closest('[disabled]')) continue
      const fg = parse(cs.color)
      if (fg.length === 4 && fg[3] === 0) continue // gradient-clipped text (decorative headings)
      const bg = background(el)
      if (bg === 'gradient') {
        skipped.push(text)
        continue
      }
      const [a, b] = [lum(fg.slice(0, 3)), lum(bg)]
      measured.push({ text: text.slice(0, 40), ratio: +((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2) })
    }
    return { measured, skipped }
  }, selector)

/** Save a screenshot of a failed test to e2e/artifacts/ (uploaded by CI). */
export async function screenshotOnFailure(page: Page | undefined, testName: string, failed: boolean) {
  if (!failed || !page) return
  mkdirSync('e2e/artifacts', { recursive: true })
  await page.screenshot({ path: `e2e/artifacts/${testName.replace(/[^\w-]+/g, '_').slice(0, 80)}.png`, fullPage: true })
}
