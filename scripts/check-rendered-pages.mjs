import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const dist = new URL('../frontend/dist/', import.meta.url)
const sitemap = await fs.readFile(new URL('sitemap.xml', dist), 'utf8')
const routes = [...sitemap.matchAll(/<loc>https:\/\/sanitiseai\.com([^<]*)<\/loc>/g)].map((m) => m[1] || '/')
const home = await fs.readFile(new URL('index.html', dist), 'utf8')
const redirects = await fs.readFile(new URL('_redirects', dist), 'utf8')
const titles = new Set()
const descriptions = new Set()
const guides = JSON.parse(
  await fs.readFile(new URL('../frontend/src/lib/workflowExamples.json', import.meta.url)),
)
assert.equal(new Set(routes).size, routes.length)
for (const slug of Object.keys(guides)) assert(routes.includes('/use-cases/' + slug), slug)
for (const route of routes) {
  const page = await fs.readFile(
    new URL(route === '/' ? 'index.html' : route.slice(1) + '.html', dist),
    'utf8',
  )
  assert.equal((page.match(/<h1[\s>]/g) || []).length, 1, route)
  assert.match(page, /content="index, follow"/)
  const title = page.match(/<title>([^<]+)<\/title>/)?.[1]
  const description = page.match(/id="meta-description"[^>]*content="([^"]+)"/)?.[1]
  assert(title && !titles.has(title), route + ': missing/duplicate title')
  assert(description && !descriptions.has(description), route + ': missing/duplicate description')
  titles.add(title)
  descriptions.add(description)
  assert(!/fonts\.googleapis|fonts\.gstatic|googletagmanager/.test(page))
  if (route === '/' || route === '/tool') {
    const schemas = [
      ...page.matchAll(/<script type="application\/ld\+json" data-page-schema>(.*?)<\/script>/g),
    ]
    assert.equal(schemas.length, 1)
    const schema = JSON.parse(schemas[0][1])
    assert.equal(schema['@type'], route === '/' ? 'WebSite' : 'WebApplication')
    assert.equal(schema.url, 'https://sanitiseai.com' + route)
  }
  for (const [, href] of page.matchAll(/<a\s[^>]*?href="([/#][^"]*)"/g)) {
    const { pathname, hash } = new URL(href, 'https://sanitiseai.com' + route)
    if (!routes.includes(pathname)) {
      assert(/\.(txt|json|zip)$/.test(pathname), route + ' invalid link ' + href)
      await fs.access(new URL(pathname.slice(1), dist))
    } else if (pathname === '/tool' && hash.startsWith('#example-')) {
      assert(Object.hasOwn(guides, hash.slice(9)), href)
    } else if (hash) {
      const target = await fs.readFile(
        new URL(pathname === '/' ? 'index.html' : pathname.slice(1) + '.html', dist),
        'utf8',
      )
      assert(target.includes('id="' + hash.slice(1) + '"'), route + ' missing anchor ' + href)
    }
  }
  assert.equal((page.match(/rel="canonical"/g) || []).length, 1)
  assert(page.includes(`href="https://sanitiseai.com${route}"`), `${route}: canonical mismatch`)
  assert.equal((page.match(/<main[\s>]/g) || []).length, 1)
  assert(!page.includes('FAQPage'), 'Unscoped FAQ schema')
  assert(!page.includes('googlesyndication'), 'Advertising script present')
  assert.match(
    page,
    /<link rel="stylesheet" href="\/assets\/[A-Za-z]+Page-/,
    `${route}: missing prerendered page CSS`,
  )
  if (route !== '/') assert(redirects.includes(`${route} ${route}.html 200`))
  if (route.startsWith('/use-cases/')) {
    const slug = route.split('/').pop()
    assert(home.includes('href="' + route + '"'), route)
    assert(page.includes('https://schema.org/BreadcrumbList'))
    assert(page.includes('href="/tool#example-' + slug + '"'), slug)
    assert(page.includes(guides[slug].input), slug)
    assert(page.replace(/<[^>]+>/g, '').includes(guides[slug].output), slug)
    for (const other of guides[slug].related) assert(page.includes('href="/use-cases/' + other + '"'))
  }
}
const missing = await fs.readFile(new URL('404.html', dist), 'utf8')
assert.match(missing, /noindex, follow/)
assert(!missing.includes('rel="canonical"'))
const config = await fs.readFile(new URL('../netlify.toml', import.meta.url), 'utf8')
assert.match(config, /from = "\/\*"\s+to = "\/404.html"\s+status = 404/)
console.log(
  `PASS: ${routes.length} prerendered routes, page styles, canonical links, internal links and 404 configuration`,
)
