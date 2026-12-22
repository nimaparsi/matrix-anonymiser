import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import handle from '../netlify/functions/anonymize.mjs'
import { pathToFileURL } from 'node:url'
delete process.env.REDIS_REST_URL
delete process.env.REDIS_REST_TOKEN
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
const errors = []
const sent = []
page.setDefaultTimeout(3000)
page.on('pageerror', (error) => errors.push(error.message))
await page.route('https://**/*', (route) =>
  route.fulfill({ body: '<html><head></head><body></body></html>', contentType: 'text/html' }),
)
await page.exposeFunction('sanitizeFixture', async (text) => {
  sent.push(text)
  const response = await handle(
    new Request('https://local.test/api/anonymize', { method: 'POST', body: JSON.stringify({ text }) }),
    { ip: '192.0.2.11' },
  )
  const data = await response.json()
  await new Promise((done) => setTimeout(done, 130))
  return {
    ok: true,
    anonymizedText: data.anonymized_text,
    entityCount: data.entities.length,
    entities: data.entities.map(({ type }) => ({ type })),
  }
})
await page.addInitScript(() => {
  window.chrome.runtime = {
    onMessage: { addListener: (fn) => (window.selectionAction = fn) },
    sendMessage: (msg, cb) => window.sanitizeFixture(msg.payload.text).then(cb),
  }
  window.chrome.storage = {
    local: { get: (defaults, cb) => cb(defaults), set: () => {} },
    onChanged: { addListener: (fn) => (window.preference = fn) },
  }
})
try {
  await page.goto('https://chatgpt.com/')
  await page.setContent(
    '<style>body{padding:120px}form{margin:90px}textarea{width:380px;height:120px}</style><form id="draft"><textarea id="prompt-textarea"></textarea><button aria-label="Send" type="submit">Send</button></form><form id="login"><input type="password"><textarea></textarea><button>Submit</button></form>',
  )
  await page.addScriptTag({ path: 'chrome-extension/content.js' })
  await page.evaluate(() => {
    window.submitted = []
    document.addEventListener('submit', (e) => {
      e.preventDefault()
      window.submitted.push(e.target.id)
    })
  })
  const field = page.locator('#prompt-textarea')
  const action = page.locator('#sanitise-ai-button')
  await field.fill('Email: sample@example.com')
  await action.waitFor()
  const f = await page.locator('#draft').boundingBox()
  const b = await action.boundingBox()
  assert(b.y + b.height < f.y || b.y > f.y + f.height)
  await action.click()
  await page.waitForFunction(() => document.querySelector('#prompt-textarea').value === 'Email: [Email 1]')
  await field.fill('keep@example.com keep@example.com')
  await field.evaluate((el) => {
    el.setSelectionRange(17, 33)
    window.selectionAction({ type: 'SANITISE_SELECTED_TEXT', payload: { text: 'keep@example.com' } })
  })
  await page.waitForTimeout(300)
  assert.equal(await field.inputValue(), 'keep@example.com [Email 1]')
  await field.fill('draft@example.com')
  await action.click()
  await field.fill('New draft')
  await page.waitForTimeout(300)
  assert.equal(await field.inputValue(), 'New draft')
  await page.evaluate(() => window.preference({ autoModeEnabled: { newValue: true } }, 'local'))
  const before = sent.length
  await page.locator('#login textarea').fill('Never submitted to the service')
  await page.locator('#login button').click()
  await page.waitForTimeout(240)
  assert.equal(sent.length, before)
  await field.fill('contact@example.com')
  await page.locator('#draft button').click()
  await page.waitForTimeout(420)
  assert.equal(await field.inputValue(), '[Email 1]')
  assert.deepEqual(await page.evaluate(() => window.submitted), ['login', 'draft'])
  await field.fill('edited@example.com')
  await page.locator('#draft button').click()
  await field.fill('Edited while waiting')
  await page.waitForTimeout(420)
  assert.deepEqual(await page.evaluate(() => window.submitted), ['login', 'draft'])
  assert.equal(await field.inputValue(), 'Edited while waiting')
  await page.setViewportSize({ width: 450, height: 270 })
  await page.waitForTimeout(350)
  assert.equal(errors.length, 0)
  console.log(
    'Manual, placement, duplicate selection, password form exclusion, automatic and interrupted drafts OK',
  )

  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(pathToFileURL(process.cwd() + '/chrome-extension/popup.html').href)
  const input = page.locator('#quick-input')
  const button = page.locator('#quick-sanitise')
  await input.fill('demo@example.com')
  await button.click()
  await input.fill('Other draft')
  await page.waitForTimeout(300)
  assert.equal(await input.inputValue(), 'Other draft')
  const sample = 'Contact: Alex Morgan\nEmail: alex@example.com\nThe parcel is two days late.'
  await input.fill(sample)
  await button.click()
  await page.waitForTimeout(300)
  assert.equal(
    await input.inputValue(),
    'Contact: [Person 1]\nEmail: [Email 1]\nThe parcel is two days late.',
  )
  assert.deepEqual(errors, [])
  console.log('Popup edit protection and local engine result OK')
} finally {
  await browser.close()
}
