import { chromium } from 'playwright'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
import handle from '../netlify/functions/anonymize.mjs'
const guides = JSON.parse(await fs.readFile('frontend/src/lib/workflowExamples.json', 'utf8'))
const base = 'https://sanitiseai.com'
delete process.env.REDIS_REST_URL
delete process.env.REDIS_REST_TOKEN
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const context = await browser.newContext()
const page = await context.newPage()
page.setDefaultTimeout(4000)
const failures = []
const receipts = []
let analytics = 0
const output = page.locator('.tool-page__output')
page.on('pageerror', (e) => failures.push(e.message))
page.on('console', (m) => {
  if (['warning', 'error'].includes(m.type())) failures.push(m.text().slice(0, 170))
})
await context.route('**/*', async (route) => {
  const req = route.request()
  const url = new URL(req.url())
  if (url.host === 'www.googletagmanager.com') {
    analytics++
    return route.fulfill({ contentType: 'application/javascript', body: '' })
  }
  if (url.origin !== base) {
    failures.push('external ' + url.host)
    return route.abort()
  }
  if (url.pathname === '/api/anonymize') {
    receipts.push(req.postDataJSON())
    const result = await handle(
      new Request('https://local.test/api/anonymize', { method: 'POST', body: req.postData() }),
      { ip: '192.0.2.44' },
    )
    await new Promise((done) => setTimeout(done, 190))
    return route.fulfill({
      status: result.status,
      contentType: 'application/json',
      body: await result.text(),
    })
  }
  const path =
    url.pathname === '/' ? '/index.html' : /\.\w+$/.test(url.pathname) ? url.pathname : url.pathname + '.html'
  const file = 'frontend/dist' + path
  try {
    await fs.access(file)
    return route.fulfill({ path: file })
  } catch {
    failures.push('missing ' + path)
    return route.abort()
  }
})
async function load(route) {
  await page.goto(base + route, { waitUntil: 'load' })
  await page.waitForFunction(() => document.querySelector('#app')?.__vue_app__)
  await page.evaluate(() => document.fonts.ready)
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  if (over > 1) failures.push('overflow ' + route + ' ' + over + ' ' + page.viewportSize().width)
  if ((await page.locator('h1').count()) !== 1) failures.push('Heading ' + route)
}
async function expectVisibleSection(id) {
  await page.waitForFunction((id) => {
    const section = document.getElementById(id)
    if (!section) return false
    const top = section.getBoundingClientRect().top
    const header = document.querySelector('.site-header').getBoundingClientRect()
    const offset = parseFloat(getComputedStyle(section).scrollMarginTop)
    return top >= header.bottom && Math.abs(top - offset) < 2
  }, id)
}

async function checkSectionLinks(mobile) {
  const before = analytics
  const heading = await page.title()
  const marker = await page.evaluate(() => performance.timeOrigin)
  const menu = page.getByRole('button', { name: 'Toggle navigation' })
  const useCases = page.locator('#site-nav a[href="/#use-cases"]')
  const expectSection = async () => {
    await page.waitForURL(base + '/#use-cases')
    await expectVisibleSection('use-cases')
    assert.equal(await page.title(), heading)
    assert.equal(await page.evaluate(() => performance.timeOrigin), marker)
    assert.equal(analytics, before)
  }

  if (mobile) await menu.click()
  const startY = await page.evaluate(() => window.scrollY)
  await useCases.click()
  await expectSection()
  if (mobile) assert.equal(await menu.getAttribute('aria-expanded'), 'false')
  await page.goBack()
  await page.waitForURL(base + '/')
  await page.waitForFunction((y) => Math.abs(window.scrollY - y) < 4, startY)
  await page.goForward()
  await expectSection()
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await page.getByRole('link', { name: 'Browse examples' }).click()
  await expectSection()
  assert.match(await page.locator('.preview').innerText(), /Secret 1/)
}

try {
  await load('/')
  await page.getByRole('button', { name: 'Reject analytics' }).click()
  for (const w of [1440, 390, 320, 850]) {
    await page.setViewportSize({ width: w, height: w === 1440 ? 900 : 844 })
    for (const path of [
      '/',
      '/tool',
      '/contact',
      '/integrations',
      '/privacy',
      '/terms',
      '/security',
      ...Object.keys(guides).map((s) => '/use-cases/' + s),
    ]) {
      await load(path)
    }
  }
  await page.setViewportSize({ width: 1280, height: 800 })
  await load('/')
  await page.getByRole('button', { name: 'Log', exact: true }).click()
  assert.match(await page.locator('.preview').innerText(), /Secret 1/)
  await checkSectionLinks(false)
  await page.locator('#use-cases a[href="/use-cases/document-redaction-before-ai"]').click()
  await page.waitForSelector('.usecase-page')
  await page.getByRole('link', { name: 'Review steps' }).click()
  await page.waitForURL(/#review$/)
  await expectVisibleSection('review')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'review')
  await page.locator('.usecase-page__breadcrumbs a[href="/#use-cases"]').click()
  await page.waitForURL(base + '/#use-cases')
  await expectVisibleSection('use-cases')
  await load('/#use-cases')
  await expectVisibleSection('use-cases')
  for (const [slug, example] of Object.entries(guides)) {
    const before = receipts.length
    await load('/use-cases/' + slug)
    await page.getByText('Open this example in the tool').click()
    await page.waitForFunction(() => document.querySelector('textarea')?.value)
    assert.equal(await page.locator('textarea').inputValue(), example.input)
    assert.equal(receipts.length, before)
    await page.getByRole('button', { name: 'Sanitise now' }).click()
    await page.waitForSelector('.tool-page__token')
    assert.equal(receipts[before].source, 'web-example')
    assert.equal((await page.locator('.tool-page__line').allTextContents()).join('\n'), example.output)
  }
  await load('/tool#example-__proto__')
  assert.equal(await page.locator('textarea').inputValue(), guides['medical-note-anonymiser'].input)
  await page.reload()
  await page.waitForFunction(() => document.querySelector('#app')?.__vue_app__)
  const field = page.locator('textarea')
  assert.equal(await field.inputValue(), '')
  await field.fill('email: example@example.com')
  await field.press('Control+Enter')
  await field.press('Control+Enter')
  await field.fill('updated draft')
  await page.waitForTimeout(420)
  assert.equal(receipts.length, Object.keys(guides).length + 1)
  assert.equal(receipts.at(-1).source, 'web-tool')
  assert.equal(await page.locator('.tool-page__line').count(), 0)
  await field.fill('email: sam@example.com')
  await field.press('Control+Enter')
  await page.waitForSelector('.tool-page__token')
  await field.fill('')
  assert.equal(await page.locator('.tool-page__output-actions button:disabled').count(), 2)
  assert(!/Email 1/.test(await output.innerText()))
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'sample.txt', mimeType: 'text/plain', buffer: Buffer.from('Hello world.') })
  await page.waitForTimeout(240)
  assert.equal(receipts.length, Object.keys(guides).length + 2)
  assert.equal(await field.inputValue(), 'Hello world.')
  const pdfPage = await context.newPage()
  await pdfPage.setContent('<p>Email: sam@example.org</p>')
  const pdf = await pdfPage.pdf()
  await pdfPage.close()
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'test.pdf', mimeType: 'application/pdf', buffer: pdf })
  await page.waitForFunction(() => document.querySelector('textarea').value.includes('sam@example.org'))
  assert.equal(receipts.length, Object.keys(guides).length + 2)
  assert.equal(analytics, 0)
  await load('/')
  await page.getByRole('button', { name: 'Analytics preferences' }).click()
  await page.getByRole('button', { name: 'Allow analytics' }).click()
  await page.waitForTimeout(200)
  assert.equal(analytics, 1)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Log', exact: true }).click()
  await checkSectionLinks(true)
  await page.locator('.hero a.btn--primary').click()
  await page.waitForURL(base + '/tool')
  await page.waitForSelector('textarea')
  assert.equal(await page.locator('#sanitiseai-google-tag').count(), 0)
  await load('/contact')
  assert.equal(analytics, 1)
  assert.equal(await page.locator('#sanitiseai-google-tag').count(), 0)
  console.log(
    'Checked 13 routes, desktop/mobile anchor history, six linked examples, stale responses, uploads and consent',
  )
} finally {
  console.log(failures.slice(0, 20))
  await browser.close()
}
assert.equal(failures.length, 0)
