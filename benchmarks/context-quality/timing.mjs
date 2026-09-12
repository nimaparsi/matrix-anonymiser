import {performance} from 'node:perf_hooks'
import fs from 'node:fs/promises'
import os from 'node:os'
import {corpus,types} from './corpus.mjs'
import {anonymizeText,shadowAnonymizeText} from '../../netlify/functions/_lib/anonymize-engine.mjs'
const modes={production:f=>anonymizeText(f.text,types),deterministic:f=>shadowAnonymizeText(f.text,types,{includeRoleCandidates:true,orgPolicy:f.orgPolicy})}
for(let i=0;i<5;i++)for(const f of corpus)for(const run of Object.values(modes))run(f)
const samples={production:[],deterministic:[]}
for(let i=0;i<10;i++)for(const f of corpus)for(const name of i%2?['production','deterministic']:['deterministic','production']){
 const start=performance.now();modes[name](f);samples[name].push(performance.now()-start)
}
const report={cpu:os.cpus()[0]?.model,node:process.version,scope:'Warm in-process 280-case synthetic corpus; ten repeats, alternating order; not API latency or cold start',modes:Object.fromEntries(Object.entries(samples).map(([name,values])=>{values.sort((a,b)=>a-b);return[name,{samples:values.length,p50Ms:values[Math.floor(values.length*.5)],p95Ms:values[Math.floor(values.length*.95)]}]}))}
await fs.writeFile(process.argv[2]||new URL('./timing.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(report,null,2))
