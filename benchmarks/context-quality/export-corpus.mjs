import fs from 'node:fs/promises'
import { corpus } from './corpus.mjs'
const ids = new Set()
for(const f of corpus){
 if(ids.has(f.id)) throw Error('Duplicate fixture '+f.id)
 ids.add(f.id)
 for(const s of [...f.sensitive,...f.keep]) if(s.start<0||s.end<=s.start||f.text.slice(s.start,s.end)!==s.text) throw Error('Invalid annotation '+f.id)
 for(const s of f.sensitive) if(f.keep.some(k=>s.start<k.end&&s.end>k.start)) throw Error('Conflicting annotation '+f.id)
}
const target=process.argv[2]
if(!target)throw Error('Pass an output JSON path')
await fs.writeFile(target,JSON.stringify(corpus.map(({id,text,split})=>({id,text,split})),null,2)+'\n')
console.log(`${corpus.length} validated synthetic cases exported (no annotations supplied to models)`)
