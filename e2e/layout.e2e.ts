/**
 * E2E — things only a real browser can measure: layout and colour contrast
 * (E2E-7 … E2E-10). jsdom does not lay pages out or compute colours.
 */
import type { Page, Viewport } from 'puppeteer'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import {
  click,
  closeBrowser,
  DESKTOP,
  dialogFit,
  field,
  LAPTOP_13,
  LAPTOP_SMALL,
  launchBrowser,
  openApp,
  PHONE,
  savedEntries,
  screenshotOnFailure,
  textContrast,
  typeInto,
} from './support'

const tdk = { id: 1, imdb_id: 'tt0468569', personal_rating: 8, mood_labels: ['Dark', 'Mind-Bending', 'Nostalgic'], watched_with: ['Nabil'] }

let page: Page | undefined
beforeAll(launchBrowser)
afterAll(closeBrowser)
afterEach(async (ctx) => {
  await screenshotOnFailure(page, ctx.task.name, ctx.task.result?.state === 'fail')
  await page?.browserContext().close()
  page = undefined
})

const LAPTOPS: [string, Viewport][] = [
  ['1440 × 900', DESKTOP],
  ['1366 × 768', LAPTOP_SMALL],
  ['1280 × 800', LAPTOP_13],
]

describe('the dialog fits on laptop screens without scrolling', () => {
  it.each(LAPTOPS)('E2E-7 add dialog, both steps and with errors, at %s', async (_size, viewport) => {
    const app = await openApp({ viewport })
    page = app.page
    await click(page, 'Add film')
    await page.keyboard.type('dark knight')
    await page.locator('::-p-aria([name="The Dark Knight (2008)"][role="button"])').wait()
    const search = await dialogFit(page)

    await click(page, 'The Dark Knight (2008)')
    await typeInto(page, 'Your rating', '11')
    await typeInto(page, 'Times rewatched', '1.5')
    await click(page, 'Add to watchlist')
    await page.locator('::-p-text(Rating must be between 0 and 10.)').wait()
    const reviewWithErrors = await dialogFit(page)

    for (const fit of [search, reviewWithErrors]) {
      expect(fit.scrolls).toBe(false)
      expect(fit.bottom).toBeLessThanOrEqual(fit.viewport)
    }
  })

  it.each(LAPTOPS)('E2E-8 edit dialog at %s', async (_size, viewport) => {
    const app = await openApp({ viewport, entries: [tdk] })
    page = app.page
    await click(page, 'The Dark Knight')
    await page.locator('::-p-aria([name="Edit film"][role="dialog"])').wait()
    const fit = await dialogFit(page)
    expect(fit.scrolls).toBe(false)
    expect(fit.bottom).toBeLessThanOrEqual(fit.viewport)
  })
})

describe('phones', () => {
  it('E2E-9 nothing overflows sideways at 390px, and a film can still be added', async () => {
    const app = await openApp({ viewport: PHONE, entries: [tdk] })
    page = app.page
    const overflow = () => page!.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(await overflow()).toBeLessThanOrEqual(0)

    // The dialog is position: fixed, so it never widens the page itself —
    // check its own edges against the screen as well.
    const dialogEdges = () =>
      page!.evaluate(() => {
        const r = document.querySelector('[role=dialog]')!.getBoundingClientRect()
        return { left: Math.floor(r.left), right: Math.ceil(r.right), screen: window.innerWidth }
      })

    await click(page, 'Add film')
    let edges = await dialogEdges()
    expect(edges.left).toBeGreaterThanOrEqual(0)
    expect(edges.right).toBeLessThanOrEqual(edges.screen)

    await page.keyboard.type('shawshank')
    await click(page, 'The Shawshank Redemption (1994)')
    expect(await overflow()).toBeLessThanOrEqual(0)
    edges = await dialogEdges()
    expect(edges.right).toBeLessThanOrEqual(edges.screen)
    await click(page, 'Rate 7 out of 10')
    await click(page, 'Add to watchlist')
    await page.waitForFunction(() => !document.querySelector('[role=dialog]'))
    expect((await savedEntries(page)).map((e) => e.imdb_id)).toEqual(['tt0468569', 'tt0111161'])
  })
})

describe('readability', () => {
  it('E2E-10 every piece of text in the dialog has at least 4.5:1 contrast (WCAG AA)', async () => {
    const app = await openApp()
    page = app.page
    await click(page, 'Add film')
    await page.keyboard.type('dark knight')
    await page.locator('::-p-aria([name="The Dark Knight (2008)"][role="button"])').wait()
    const search = await textContrast(page, '[role=dialog]')

    await click(page, 'The Dark Knight (2008)')
    await typeInto(page, 'Your rating', '11')
    await click(page, 'Add to watchlist')
    await page.locator('::-p-text(Rating must be between 0 and 10.)').wait()
    await (await field(page, 'Moods')).click() // open the mood panel too (after submitting, which closes it)
    await page.locator('::-p-text(Add your own mood)').wait()
    const review = await textContrast(page, '[role=dialog]')

    const low = [...search.measured, ...review.measured].filter((t) => t.ratio < 4.5)
    expect(low).toEqual([])
    // the audit really looked at the form, including labels, hints and the error
    const texts = review.measured.map((t) => t.text)
    for (const expected of ['Your rating', 'Times rewatched', 'Notes', 'Rating must be between 0 and 10.', 'Add your own mood']) {
      expect(texts).toContain(expected)
    }
    // Text on the gold gradient cannot be measured here; it was checked by hand (4.80–7.05:1).
    expect([...new Set([...search.skipped, ...review.skipped])]).toEqual(['Add to watchlist'])
  })
})
