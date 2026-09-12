import fs from 'node:fs/promises'
import os from 'node:os'
import { performance } from 'node:perf_hooks'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
import fixtures from './fixtures.mjs'
import { score, summarize } from './metrics.mjs'
const start=performance.now()
// Alternate adapters must export anonymizeText(text, types) -> { entities, anonymized_text }.
const engine = process.env.PII_ENGINE ? pathToFileURL(process.env.PII_ENGINE) : new URL('../../netlify/functions/_lib/anonymize-engine.mjs',import.meta.url)
const { anonymizeText } = await import(engine.href)
const importMs=performance.now()-start
const types=['PERSON','ORG','EMAIL','PHONE','ADDRESS','DATE','URL','API_KEY','PRIVATE_KEY','CREDIT_CARD','GOVERNMENT_ID','USERNAME','IP_ADDRESS','COMPANY_REGISTRATION_NUMBER','EMPLOYEE_ID','INVOICE_NUMBER','BOOKING_REFERENCE','TICKET_REFERENCE','ORDER_ID','TRANSACTION_ID','BANK_ACCOUNT','CRYPTO_WALLET']
const rows=[], latencies=[]
for(const f of fixtures){
 const cold=performance.now();const result=await anonymizeText(f.text,types);const firstMs=performance.now()-cold
 const detections=result.entities||[]
 for(let i=0;i<10;i++){const t=performance.now();await anonymizeText(f.text,types);latencies.push(performance.now()-t)}
 rows.push({id:f.id,policy:f.policy,text:f.text,output:result.anonymized_text,expected:f.sensitive,keep:f.keep,detections,firstMs,metrics:score(f,detections)})
}
latencies.sort((a,b)=>a-b)
let commit='unknown';try{commit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()}catch{}
const documentLatency = []
for (const chars of [10000,50000]) {
 const text = 'John Smith reviewed the contract for services in Czechia. Email john@example.com for questions. '.repeat(Math.ceil(chars / 90)).slice(0,chars)
 const samples=[]
 for(let i=0;i<5;i++){const t=performance.now();await anonymizeText(text,types);samples.push(performance.now()-t)}
 samples.sort((a,b)=>a-b)
 documentLatency.push({chars,p50Ms:samples[2],maxOfFiveMs:samples[4],note:'Repeated synthetic text, performance only; not an accuracy evaluation or p95 estimate'})
}
const report={documentLatency,date:new Date().toISOString(),commit,scope:'Synthetic local engine evaluation; no API calls or model inference. Proposed contextual ORG policy scored separately.',environment:{node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0]?.model},resource:{moduleImportMs:importMs,warmP50Ms:latencies[Math.floor(latencies.length*.5)],warmP95Ms:latencies[Math.floor(latencies.length*.95)],rssBytes:process.memoryUsage().rss,peakRssKiB:process.resourceUsage().maxRSS,modelDownloadBytes:0},summary:summarize(rows),common:summarize(rows.filter(r=>r.policy==='common')),contextualOrg:summarize(rows.filter(r=>r.policy==='contextual-org')),strictOrg:summarize(rows.filter(r=>r.policy==='strict-org')),rows}
await fs.writeFile(new URL('./baseline.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify({...report,rows:undefined},null,2))
console.log('Failing cases:',rows.filter(r=>r.metrics.keepHits||r.metrics.exact<r.metrics.expected||r.metrics.falsePositives).map(r=>r.id).join(', '))
if(process.argv.includes('--strict') && rows.some(r=>r.metrics.keepHits||r.metrics.exact<r.metrics.expected||r.metrics.falsePositives))process.exitCode=1
