import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import vm from 'node:vm'
import {marketingPage,parseConsent,needsDocumentNavigation} from '../frontend/src/lib/analytics.ts'

test('analytics allowlist excludes tool, contact, unknown URLs and all query/hash data',()=>{
 for(const path of ['/tool','/contact','/random','/use-cases/not-real','/?email=private','/security#private','/tool/'])
  assert.equal(marketingPage('https://sanitiseai.com'+path),null)
 for(const host of ['http://sanitiseai.com','https://www.sanitiseai.com','http://localhost:5173','https://preview.netlify.app'])assert.equal(marketingPage(host+'/'),null)
 assert.deepEqual(marketingPage('https://sanitiseai.com/security'),{page_location:'https://sanitiseai.com/security',page_title:'Security',page_referrer:''})
})
test('invalid, expired or future consent fails closed',()=>{
 for(const raw of [null,'bad','{}','{"choice":"granted"}',JSON.stringify({choice:'granted',at:0}),JSON.stringify({choice:'granted',at:Date.now()+100000})])assert.equal(parseConsent(raw),null)
 assert.equal(parseConsent(JSON.stringify({choice:'granted',at:Date.now()})),'granted')
 assert.equal(parseConsent(JSON.stringify({choice:'denied',at:Date.now()})),'denied')
})
test('sensitive and marketing documents are isolated including query and back navigation',()=>{
 const origin='https://sanitiseai.com'
 for(const [from,to,loaded] of [['/','/tool',true],['/tool','/',false],['/','/contact',false],['/?private=x','/',false],['/security','/privacy',true]])assert.equal(needsDocumentNavigation(origin,from,to,loaded),true)
 assert.equal(needsDocumentNavigation(origin,'/tool','/contact',false),false)
 assert.equal(needsDocumentNavigation(origin,'/','/',true),false)
})
test('section jumps and history never reassign the current document', () => {
  const origin = 'https://sanitiseai.com'
  const cases = [
    ['/', '/#use-cases'],
    ['/#use-cases', '/'],
    ['/#use-cases', '/#main-content'],
    ['/use-cases/pii-redaction-tool', '/use-cases/pii-redaction-tool#review'],
    ['/privacy', '/privacy#website-analytics'],
    ['/security?test=1', '/security?test=1#evaluation'],
  ]
  for (const loaded of [false, true]) {
    for (const [from, to] of cases) {
      assert.equal(needsDocumentNavigation(origin, from, to, loaded), false, from + ' to ' + to)
    }
    assert.equal(needsDocumentNavigation(origin, '/', '/?private=x#use-cases', loaded), true)
  }
  assert.equal(marketingPage(origin + '/#use-cases'), null)
  assert.equal(needsDocumentNavigation(origin, '/#use-cases', '/tool', true), true)
  assert.equal(needsDocumentNavigation(origin, '/#use-cases', '/contact', true), true)
})

function harness(path='/') {
 const scripts=[],deleted=[],storage=new Map();let reloads=0
 const context={URL,Date,window:{location:{href:'https://sanitiseai.com'+path,reload:()=>reloads++}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},document:{createElement:()=>({}),head:{appendChild:s=>scripts.push(s)},get cookie(){return '_ga=abc; _ga_ZW9TN4SG5T=xyz; essential=keep'},set cookie(v){deleted.push(v)}}}
 const source=stripTypeScriptTypes(readFileSync(new URL('../frontend/src/lib/analytics.ts',import.meta.url),'utf8')).replace(/^export /gm,'')+'\nthis.api={startAnalytics,saveConsent,enforceStoredConsent};'
 vm.runInNewContext(source,context)
 return {context,scripts,deleted,api:context.api,reloads:()=>reloads}
}
test('no Google script until consent; one tag and one canonical page view after consent',()=>{
 const h=harness();h.api.startAnalytics();assert.equal(h.scripts.length,0)
 h.api.saveConsent('denied');assert.equal(h.scripts.length,0)
 h.api.saveConsent('granted');h.api.startAnalytics();assert.equal(h.scripts.length,1)
 const calls=h.context.window.dataLayer.map(x=>Array.from(x))
 assert.equal(calls[0][0],'consent');assert.equal(calls[0][2].analytics_storage,'denied')
 assert.equal(calls.filter(c=>c[0]==='event').length,1)
 const config=calls.find(c=>c[0]==='config')[2]
 assert.equal(config.send_page_view,false);assert.equal(config.allow_google_signals,false)
 assert.equal(config.page_referrer,'');assert.equal(config.page_location,'https://sanitiseai.com/')
 h.api.saveConsent('denied');assert.equal(h.reloads(),1)
 assert.ok(h.context.window['ga-disable-G-ZW9TN4SG5T'])
 assert.ok(h.deleted.every(v=>!v.startsWith('essential=')))
})
test('granting consent on private/query pages never loads Google',()=>{
 for(const path of ['/tool','/contact','/?secret=test']){
  const h=harness(path);h.api.saveConsent('granted');assert.equal(h.scripts.length,0)
 }
})
test('revocation in another tab unloads an active tag',()=>{
 const h=harness();h.api.saveConsent('granted');h.context.localStorage.setItem('sanitiseai.analytics-consent.v1','null');h.api.enforceStoredConsent();assert.equal(h.reloads(),1)
})
