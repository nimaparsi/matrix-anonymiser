import test from 'node:test'
import assert from 'node:assert/strict'
import {anonymizeText,shadowAnonymizeText} from '../netlify/functions/_lib/anonymize-engine.mjs'
import {corpus,types} from '../benchmarks/context-quality/corpus.mjs'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
const options={includeRoleCandidates:true,orgPolicy:'contextual'}
test('explicit relationship pairs are private; generic references are not new private relationships',()=>{
 for(const text of ['Client: Vodafone','Employer: Microsoft','Works at Microsoft','Bank: Barclays','Supplier: Apple','Insurer: Aviva','Doctor: May','The account holder is Jordan.']){
  const r=shadowAnonymizeText(text,types,options)
  assert.ok(r.entities.length,text)
 }
 for(const text of ['Powered by Microsoft','Microsoft Teams','Vodafone is a mobile network provider.','Jordan is a country.','Review in May.']){
  const r=shadowAnonymizeText(text,types,options)
  assert.equal(r.entities.length,0,text)
 }
})
test('strong native credentials survive model spans and public-word protection',()=>{
 for(const text of ['password=Slovakia','password=Accessibility','john@example.com']) {
  const before=shadowAnonymizeText(text,types,options)
  const after=shadowAnonymizeText(text,types,{...options,modelCandidates:[{type:'PERSON',start:0,end:text.length}]})
  for(const e of before.entities) assert.ok(after.entities.some(d=>d.start===e.start&&d.end===e.end&&d.type===e.type))
 }
})
test('all expanded production output digests remain identical',()=>{
 const hashes=JSON.parse(fs.readFileSync(new URL('../benchmarks/context-quality/production-expanded-digests.json',import.meta.url)))
 for(const f of corpus)assert.equal(createHash('sha256').update(JSON.stringify(anonymizeText(f.text,types))).digest('hex'),hashes[f.id],f.id)
})
