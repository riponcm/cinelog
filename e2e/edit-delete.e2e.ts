/**
 * E2E — editing and deleting a saved film (E2E-5, E2E-6).
 */
import type { Page } from 'puppeteer'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { click, closeBrowser, launchBrowser, openApp, savedEntries, screenshotOnFailure, typeInto, waitForApp } from './support'

const tdk = { id: 1, imdb_id: 'tt0468569', personal_rating: 8, mood_labels: ['Dark'], watch_date: '2024-03-01', watch_location: 1 }

let page: Page | undefined
beforeAll(launchBrowser)
afterAll(closeBrowser)
afterEach(async (ctx) => {
  await screenshotOnFailure(page, ctx.task.name, ctx.task.result?.state === 'fail')
  await page?.browserContext().close()
  page = undefined
})

describe('editing and deleting', () => {
  it('E2E-5 clicking a film opens the editor; a change is saved and survives a reload', async () => {
    const app = await openApp({ entries: [tdk] })
    page = app.page
    await click(page, 'The Dark Knight')
    await page.locator('::-p-aria([name="Edit film"][role="dialog"])').wait()
    await typeInto(page, 'Your rating', '9.5')
    await click(page, 'Save changes')
    await page.waitForFunction(() => !document.querySelector('[role=dialog]'))
    await page.locator('::-p-text(Me 9.5)').wait()

    await page.reload()
    await waitForApp(page)
    await page.locator('::-p-text(Me 9.5)').wait()
    expect(await savedEntries(page)).toEqual([expect.objectContaining({ id: 1, personal_rating: 9.5, watch_location: 1 })])
  })

  it('E2E-6 deleting asks first, then removes the film for good', async () => {
    const app = await openApp({ entries: [tdk] })
    page = app.page
    await click(page, 'The Dark Knight')
    await click(page, 'Delete')
    await page.locator('::-p-text(from your watchlist?)').wait()
    await click(page, 'Delete film')
    await page.locator('::-p-aria([name="Your watchlist is empty"][role="heading"])').wait()

    await page.reload()
    await waitForApp(page)
    await page.locator('::-p-aria([name="Your watchlist is empty"][role="heading"])').wait()
    expect(await savedEntries(page)).toEqual([])
  })
})
