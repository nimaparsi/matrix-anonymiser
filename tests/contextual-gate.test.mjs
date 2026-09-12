import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { anonymizeText, shadowAnonymizeText } from '../netlify/functions/_lib/anonymize-engine.mjs'
import { enrichCandidate, contextualDecision, protectedContexts, validateModelCandidates } from '../netlify/functions/_lib/contextual-gate.mjs'
const candidate = (text,type='PERSON', extra={}) => enrichCandidate({type,start:0,end:text.length,score:.9,provenance:'heuristic',ruleId:'test',...extra})
test('production outputs match pre-change golden, including options and opt-in attempts',()=>{
 const fixtures=JSON.parse(fs.readFileSync(new URL('../benchmarks/context-quality/production-golden.json',import.meta.url)))
 for(const f of fixtures){
  assert.deepEqual(anonymizeText(f.text,f.types,f.options),f.result,f.id)
  assert.deepEqual(anonymizeText(f.text,f.types,{...f.options,contextualShadow:true,orgPolicy:'contextual',includeRoleCandidates:true,modelCandidates:[]}),f.result,f.id)
 }
})
test('strong identifiers cannot be vetoed, irrespective of protected text',()=>{
 for(const type of ['EMAIL','PHONE','API_KEY','PRIVATE_KEY','GOVERNMENT_ID','BANK_ACCOUNT','CREDIT_CARD','USERNAME','DATE']) {
  const text='Czechia', c=candidate(text,type,{provenance:'regex'})
  assert.equal(contextualDecision(text,c,protectedContexts(text)).action,'redact')
 }
 assert.equal(contextualDecision('Summary',candidate('Summary','PERSON',{provenance:'structured'}),protectedContexts('Summary')).action,'redact')
})
test('uncertainty and private relationships remain redacted',()=>{
 for(const text of ['Jordan','May','My colleague is Czechia.','Contact: Czechia','Patient: Summary','Address: Isle of Man']) {
  const word=text.split(/[: ]/).filter(Boolean).at(-1), start=text.lastIndexOf(word)
  assert.notEqual(contextualDecision(text,candidate(text,'PERSON',{start,end:text.length}),protectedContexts(text)).action,'keep')
 }
})
test('gate runs before overlap and does not seed aliases from kept public text',()=>{
 const text='The Web Content Accessibility Guidelines apply. Guidelines reviewed this.'
 const r=shadowAnonymizeText(text,['PERSON','ORG'])
 assert.ok(r.shadow.decisions.some(d=>d.action==='keep'&&d.reason==='public-standard'))
 assert.ok(r.shadow.decisions.every(d=>d.ruleId&&d.provenance&&d.strength))
 assert.ok(!r.shadow.decisions.some(d=>d.provenance==='coreference'&&text.slice(d.start,d.end)==='Guidelines'))
})
test('Jordan recovery is independently opt-in, never changes baseline',()=>{
 const text='The account holder is Jordan.'
 assert.equal(anonymizeText(text,['PERSON']).entities.length,0)
 assert.equal(shadowAnonymizeText(text,['PERSON']).entities.length,0)
 assert.deepEqual(shadowAnonymizeText(text,['PERSON'],{includeRoleCandidates:true}).entities[0].span,{start:22,end:28})
 assert.equal(shadowAnonymizeText(text,[],{includeRoleCandidates:true}).entities.length,0)
})
test('model candidates are bounded additive spans, never trusted vetoes',()=>{
 assert.throws(()=>validateModelCandidates('abc',['PERSON'],[{type:'PERSON',start:-1,end:2}]))
 assert.throws(()=>validateModelCandidates('😀',['PERSON'],[{type:'PERSON',start:1,end:2}]))
 assert.throws(()=>validateModelCandidates('abc',[],[{type:'PERSON',start:0,end:2}]))
 const input={type:'PERSON',start:0,end:3,score:1,strength:'strong',action:'keep',ruleId:'forged'}
 const pool=validateModelCandidates('abc',['PERSON'],[input,input])
 assert.equal(pool.length,1);assert.equal(enrichCandidate(pool[0]).strength,'weak');assert.equal(pool[0].score,.5)
 assert.equal(shadowAnonymizeText('abc',['PERSON'],{modelCandidates:pool}).entities[0].type,'PERSON')
 const text='john@example.com'
 assert.equal(shadowAnonymizeText(text,['PERSON','EMAIL'],{modelCandidates:[{type:'PERSON',start:0,end:text.length}]}).entities[0].type,'EMAIL')
})
test('organisation policy is explicit; employer relationship wins',()=>{
 const text='Use WhatsApp to contact support.'
 assert.ok(shadowAnonymizeText(text,['PERSON','ORG']).entities.length)
 assert.equal(shadowAnonymizeText(text,['PERSON','ORG'],{orgPolicy:'contextual'}).entities.length,0)
 assert.ok(shadowAnonymizeText('Employer: WhatsApp',['PERSON','ORG'],{orgPolicy:'contextual'}).entities.length)
})

test('protected phrase fragments do not bypass identifying labels',()=>{
 const text='Contact: Web Content Accessibility Guidelines'
 const c=candidate(text,'PERSON',{start:text.indexOf('Content'),end:text.length})
 assert.equal(contextualDecision(text,c,protectedContexts(text)).action,'redact')
})
