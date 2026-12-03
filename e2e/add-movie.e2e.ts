/**
 * E2E — adding a film in a real browser (E2E-1 … E2E-4).
 */
import type { Page } from 'puppeteer'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import {
  click,
  closeBrowser,
  dialogIsOpen,
  field,
  launchBrowser,
  openApp,
  pickFilm,
  savedEntries,
  screenshotOnFailure,
  waitForApp,
} from './support'

let page: Page | undefined
beforeAll(launchBrowser)
afterAll(closeBrowser)
afterEach(async (ctx) => {
  await screenshotOnFailure(page, ctx.task.name, ctx.task.result?.state === 'fail')
  await page?.browserContext().close()
  page = undefined
})

describe('adding a film', () => {
  it('E2E-1 Enter in the custom mood box adds the mood and does not submit the form', async () => {
    const app = await openApp()
    page = app.page
    await pickFilm(page, 'dark knight', 'The Dark Knight (2008)')
    await (await field(page, 'Moods')).click()
    await (await field(page, 'Add your own mood')).type('Cozy')
    await page.keyboard.press('Enter')
    await page.locator('::-p-aria([name="Remove Cozy"][role="button"])').wait()

    expect(await dialogIsOpen(page)).toBe(true)
    expect(app.log.lookups).toEqual([]) // submitting would have looked the film up
    expect(await savedEntries(page)).toEqual([])
  })

  it('E2E-2 search, pick, rate and save — the film is listed and survives a reload', async () => {
    const app = await openApp()
    page = app.page
    await pickFilm(page, 'dark knight', 'The Dark Knight (2008)')
    await click(page, 'Rate 9 out of 10')
    await (await field(page, 'Moods')).click()
    await click(page, 'Dark')
    await page.keyboard.press('Escape') // closes only the mood panel
    await (await field(page, 'Notes')).type('Why so serious?')
    await click(page, 'Add to watchlist')

    await page.waitForFunction(() => !document.querySelector('[role=dialog]'))
    await page.locator('::-p-aria([name="The Dark Knight"][role="heading"])').wait()
    expect(await savedEntries(page)).toEqual([
      expect.objectContaining({ imdb_id: 'tt0468569', personal_rating: 9, mood_labels: ['Dark'], comments: 'Why so serious?' }),
    ])

    await page.reload()
    await waitForApp(page)
    await page.locator('::-p-aria([name="The Dark Knight"][role="heading"])').wait()
    expect(await page.$eval('header', (h) => h.textContent)).toContain('1 Films Watched')
  })

  it('E2E-3 keyboard only: open with Enter, Escape closes, focus returns to "Add film"', async () => {
    const app = await openApp()
    page = app.page
    await page.focus('::-p-aria([name="Add film"][role="button"])')
    await page.keyboard.press('Enter')
    await page.locator('::-p-aria([name="Add a film"][role="dialog"])').wait()
    expect(await page.evaluate(() => document.activeElement?.getAttribute('placeholder'))).toBe(
      'Search by title or paste an IMDb link',
    )
    await page.keyboard.press('Escape')
    expect(await dialogIsOpen(page)).toBe(false)
    expect(await page.evaluate(() => document.activeElement?.textContent?.trim())).toBe('Add film')
  })

  it('E2E-4 an inactive API key is explained to the visitor', async () => {
    const app = await openApp({ omdb: { answerAll: { Response: 'False', Error: 'Invalid API key!' } } })
    page = app.page
    await click(page, 'Add film')
    await page.keyboard.type('dark knight')
    await page.locator('::-p-text(OMDb rejected the API key)').wait()
  })
})
