import fs from 'node:fs/promises'
import { performance } from 'node:perf_hooks'
import { anonymizeText, shadowAnonymizeText } from '../../netlify/functions/_lib/anonymize-engine.mjs'
import originalFixtures from './fixtures.mjs'
import adversarial from './adversarial.mjs'
import os from 'node:os'
import { createHash } from 'node:crypto'
const sourceHashes = Object.fromEntries(await Promise.all(['anonymize-engine.mjs','contextual-gate.mjs'].map(async name => [name,createHash('sha256').update(await fs.readFile(new URL('../../netlify/functions/_lib/'+name,import.meta.url))).digest('hex')])))
const fixtures = [...originalFixtures,...adversarial]
import { score, summarize } from './metrics.mjs'
const types = ['PERSON','ORG','EMAIL','PHONE','ADDRESS','DATE','URL','API_KEY','PRIVATE_KEY','CREDIT_CARD','GOVERNMENT_ID','USERNAME','IP_ADDRESS','COMPANY_REGISTRATION_NUMBER','EMPLOYEE_ID','INVOICE_NUMBER','BOOKING_REFERENCE','TICKET_REFERENCE','ORDER_ID','TRANSACTION_ID','BANK_ACCOUNT','CRYPTO_WALLET']
const modes = ['baseline','gateOnly','gateAndRole']
const run = (mode, f) => mode === 'baseline' ? anonymizeText(f.text, types) : shadowAnonymizeText(f.text, types, { orgPolicy:f.policy === 'contextual-org' || f.orgPolicy === 'contextual' ? 'contextual' : 'strict', includeRoleCandidates:mode === 'gateAndRole' })
const covers = (detections,s) => { for(let i=s.start;i<s.end;i++) if(!detections.some(d=>d.start<=i&&d.end>i)) return false;return true }
const rows = fixtures.map(f => {
 const results = Object.fromEntries(modes.map(mode => [mode,run(mode,f)]))
 return { id:f.id, policy:f.policy, ...Object.fromEntries(modes.map(mode => [mode,{metrics:score(f,results[mode].entities),output:results[mode].anonymized_text,decisions:results[mode].shadow?.decisions}])),
  falseNegativesIntroduced:Object.fromEntries(modes.slice(1).map(mode=>[mode,f.sensitive.filter(s=>covers(results.baseline.entities,s)&&!covers(results[mode].entities,s)).length])) }
})
const summary = Object.fromEntries(modes.map(mode => [mode,summarize(rows.map(r=>r[mode]))]))
const latency = {}
const timings = Object.fromEntries(modes.map(m=>[m,[]]))
for(let i=0;i<5;i++) for(const f of fixtures) for(const mode of modes) run(mode,f)
for(let i=0;i<30;i++) for(const f of fixtures) for(const mode of [...modes.slice(i%3),...modes.slice(0,i%3)]) {
 const t=performance.now();run(mode,f);timings[mode].push(performance.now()-t)
}
for(const mode of modes){const samples=timings[mode].sort((a,b)=>a-b);latency[mode]={p50Ms:samples[Math.floor(samples.length*.5)],p95Ms:samples[Math.floor(samples.length*.95)]}}
const documentLatency=[]
for(const chars of [10000,50000]){
 const f={text:'John Smith reviewed the contract for services in Czechia. Email john@example.com. '.repeat(Math.ceil(chars/75)).slice(0,chars),policy:'common'}
 const samples=Object.fromEntries(modes.map(m=>[m,[]]))
 for(let i=0;i<5;i++) for(const mode of [...modes.slice(i%3),...modes.slice(0,i%3)]){const t=performance.now();run(mode,f);samples[mode].push(performance.now()-t)}
 documentLatency.push({chars,...Object.fromEntries(modes.map(mode=>[mode,{medianMs:samples[mode].sort((a,b)=>a-b)[2],maxMs:samples[mode][4]}]))})
}
const report={sourceHashes,environment:{node:process.version,cpu:os.cpus()[0]?.model,peakRssKiB:process.resourceUsage().maxRSS},documentLatency,originalCorpus:Object.fromEntries(modes.map(mode=>[mode,summarize(rows.filter(r=>r.policy!=='safety').map(r=>r[mode]))])),date:new Date().toISOString(),scope:'Local synthetic shadow simulation, no production output changes; role candidate recovery separate from gate',summary,
 slices:Object.fromEntries(['common','contextual-org','strict-org','safety'].map(policy=>[policy,Object.fromEntries(modes.map(mode=>[mode,summarize(rows.filter(r=>r.policy===policy).map(r=>r[mode]))]))])),
 falseNegativesIntroduced:Object.fromEntries(modes.slice(1).map(mode=>[mode,rows.reduce((n,r)=>n+r.falseNegativesIntroduced[mode],0)])),latency,modelDownloadBytes:0,rows}
await fs.writeFile(new URL('./comparison.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify({...report,rows:undefined},null,2))
console.log('Remaining:',rows.filter(r=>r.gateAndRole.metrics.falsePositives||r.gateAndRole.metrics.covered<r.gateAndRole.metrics.expected).map(r=>({id:r.id,out:r.gateAndRole.output})))
if(Object.values(report.falseNegativesIntroduced).some(Boolean))process.exitCode=1
