import test from 'node:test'
import assert from 'node:assert/strict'
import {incremental} from '../benchmarks/context-quality/evaluate-additive.mjs'
import {corpus} from '../benchmarks/context-quality/corpus.mjs'
test('incremental metric catches a loss even when a different span is gained',()=>{
 const f={sensitive:[{start:0,end:3,type:'PERSON'},{start:4,end:7,type:'PERSON'}],keep:[{start:8,end:10}]}
 const d=incremental(f,[f.sensitive[0]],[f.sensitive[1],{start:8,end:10,type:'ORG'}])
 assert.equal(d.additionalSensitiveSpans,1);assert.equal(d.falseNegativesIntroduced,1)
 assert.equal(d.falsePositivesIntroduced,1);assert.equal(d.newSafeSpansCorrupted,1)
})
test('full original bounds and unique corpus ids',()=>{
 assert.ok(corpus.length>=250);assert.equal(new Set(corpus.map(f=>f.id)).size,corpus.length)
 for(const f of corpus) for(const s of [...f.sensitive,...f.keep]) assert.equal(f.text.slice(s.start,s.end),s.text,f.id)
})
