import fs from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {performance} from 'node:perf_hooks'
import {corpus,types} from './corpus.mjs'
import {score,summarize} from './metrics.mjs'
import {anonymizeText,shadowAnonymizeText} from '../../netlify/functions/_lib/anonymize-engine.mjs'

export function covers(detections, span) {
  for(let i=span.start;i<span.end;i++) if(!detections.some(d=>d.start<=i&&d.end>i)) return false
  return true
}
export function incremental(fixture, before, after) {
  const exact = (s,ds) => ds.some(d=>d.start===s.start&&d.end===s.end&&d.type===s.type)
  const newlyFound = fixture.sensitive.filter(s=>!covers(before,s)&&covers(after,s))
  const newFalseNegatives = fixture.sensitive.filter(s=>covers(before,s)&&!covers(after,s))
  const newFalsePositives = after.filter(d=>!exact(d,before)&&!exact(d,fixture.sensitive))
  const newlyCorruptedSafe = fixture.keep.filter(s=>!before.some(d=>d.start<s.end&&d.end>s.start)&&after.some(d=>d.start<s.end&&d.end>s.start))
  return {additionalSensitiveSpans:newlyFound.length,additionalExactTypedSpans:fixture.sensitive.filter(s=>!exact(s,before)&&exact(s,after)).length,
    falseNegativesIntroduced:newFalseNegatives.length,falsePositivesIntroduced:newFalsePositives.length,newSafeSpansCorrupted:newlyCorruptedSafe.length,
    newlyFound,newFalseNegatives,newFalsePositives,newlyCorruptedSafe}
}

async function main(){
 const [tanaosPath,glinerPath,outPath]=process.argv.slice(2)
 if(!outPath)throw Error('Usage: node evaluate-additive.mjs tanaos.json gliner.json output.json')
 const files={tanaos:tanaosPath,gliner:glinerPath},models={}
 const corpusBytes=JSON.stringify(corpus.map(({id,text,split})=>({id,text,split})),null,2)+'\n'
 const corpusSha256=createHash('sha256').update(corpusBytes).digest('hex')
 for(const [name,path] of Object.entries(files)){
  const model=JSON.parse(await fs.readFile(path,'utf8'))
  if(model.corpusSha256!==corpusSha256)throw Error('Corpus differs from inference corpus: '+name)
  if(model.rows.length!==corpus.length||new Set(model.rows.map(r=>r.id)).size!==corpus.length)throw Error('Missing or duplicate inference rows')
  models[name]={...model,byId:new Map(model.rows.map(r=>[r.id,r]))}
 }
 const thresholds=[.3,.5,.7], rows=[],modes=['production','deterministic',...Object.keys(models).flatMap(m=>thresholds.map(t=>`${m}@${t}`))]
 for(const f of corpus){
  const options={includeRoleCandidates:true,orgPolicy:f.orgPolicy}
  const production=anonymizeText(f.text,types)
  const start=performance.now(),deterministic=shadowAnonymizeText(f.text,types,options),deterministicMs=performance.now()-start
  const variants={production,deterministic},metrics={},deltas={}
  const strongNative=deterministic.entities.filter(e=>deterministic.shadow.decisions.some(d=>d.strength==='strong'&&d.start===e.start&&d.end===e.end&&d.type===e.type))
  for(const [name,model] of Object.entries(models)) for(const threshold of thresholds){
   const inference=model.byId.get(f.id)
   if(!inference)throw Error('Missing fixture '+f.id)
   variants[`${name}@${threshold}`]=shadowAnonymizeText(f.text,types,{...options,modelCandidates:inference.candidates.filter(c=>c.score>=threshold)})
  }
  for(const mode of modes){
   metrics[mode]=score(f,variants[mode].entities)
   if(mode!=='production') {
    deltas[mode]=incremental(f,mode==='deterministic'?production.entities:deterministic.entities,variants[mode].entities)
    deltas[mode].strongDetectionsLost=mode==='deterministic'?0:strongNative.filter(e=>!variants[mode].entities.some(d=>d.start===e.start&&d.end===e.end&&d.type===e.type)).length
   }
  }
  rows.push({id:f.id,split:f.split,category:f.policy,text:f.text,orgPolicy:f.orgPolicy,expected:f.sensitive,keep:f.keep,deterministicMs,metrics,deltas,
   detections:Object.fromEntries(modes.map(m=>[m,variants[m].entities])),
   modelCandidateDecisions:Object.fromEntries(Object.keys(models).map(m=>[m,variants[`${m}@0.5`].shadow.decisions.filter(d=>d.provenance==='model')]))})
 }
 const summarizeRows=(subset)=>Object.fromEntries(modes.map(mode=>[mode,{
  ...summarize(subset.map(r=>({metrics:r.metrics[mode]}))),
  ...(mode==='production'?{}:Object.fromEntries(['additionalSensitiveSpans','additionalExactTypedSpans','falseNegativesIntroduced','falsePositivesIntroduced','newSafeSpansCorrupted','strongDetectionsLost'].map(key=>[key,subset.reduce((n,r)=>n+r.deltas[mode][key],0)])))
 }]))
 const hashes={}
 for(const file of ['../../netlify/functions/_lib/anonymize-engine.mjs','../../netlify/functions/_lib/contextual-gate.mjs','expanded.mjs','models/infer.py']) hashes[file]=createHash('sha256').update(await fs.readFile(new URL(file,import.meta.url))).digest('hex')
 const report={date:new Date().toISOString(),corpusSha256,sourceHashes:hashes,primaryThreshold:.5,protocol:'Both models are additive; native detections take precedence. Fixed 0.5 primary threshold; 0.3/0.7 sensitivity analysis, not selected on evaluation. Developer synthetic split, not external independent validation.',
  summary:summarizeRows(rows),splits:Object.fromEntries(['dev','eval'].map(s=>[s,summarizeRows(rows.filter(r=>r.split===s))])),
  resources:Object.fromEntries(Object.entries(models).map(([name,m])=>[name,{...m.resources,environment:m.environment,revision:m.artifact.revision}])),rows}
 await fs.writeFile(outPath,JSON.stringify(report,null,2)+'\n')
 console.log(JSON.stringify({...report,rows:undefined},null,2))
 if(rows.some(r=>Object.values(r.deltas).some(d=>d.falseNegativesIntroduced||d.strongDetectionsLost))) {
  console.error('REGRESSION: previously covered sensitive spans became uncovered; inspect report before rollout.')
  process.exitCode=1
 }
}
if(process.argv[1]&&import.meta.url===new URL('file://'+process.argv[1]).href) await main()
