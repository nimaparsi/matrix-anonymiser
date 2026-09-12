import {test} from 'node:test'
import assert from 'node:assert/strict'
import {score} from './metrics.mjs'
const f={text:'John Smith, hello',sensitive:[{start:0,end:10,type:'PERSON'}],keep:[{start:12,end:17}]}
test('partial coverage is not full PII recall',()=>assert.equal(score(f,[{start:0,end:4,type:'PERSON'}]).covered,0))
test('wrong type can cover PII but is not a typed exact match',()=>{const r=score(f,[{start:0,end:10,type:'ORG'}]);assert.equal(r.covered,1);assert.equal(r.exact,0)})
test('overredaction harms utility',()=>{const r=score(f,[{start:0,end:17,type:'PERSON'}]);assert.equal(r.keepHits,1);assert.equal(r.changedSafeChars,7)})
