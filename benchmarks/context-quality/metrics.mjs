export function score(fixture, detections) {
  const exact = fixture.sensitive.filter(s => detections.some(d => d.start === s.start && d.end === s.end && d.type === s.type)).length
  const covered = fixture.sensitive.filter(s => {
    for(let i=s.start;i<s.end;i++) if(!detections.some(d=>d.start<=i&&d.end>i)) return false
    return true
  }).length
  const keepHits = fixture.keep.filter(s=>detections.some(d=>d.start<s.end&&d.end>s.start)).length
  let safeChars=0, changedSafeChars=0
  for(let i=0;i<fixture.text.length;i++) {
    if(fixture.sensitive.some(s=>s.start<=i&&s.end>i)) continue
    safeChars++
    if(detections.some(d=>d.start<=i&&d.end>i)) changedSafeChars++
  }
  // One matching prediction per gold span. Duplicates count as false positives.
  return { expected:fixture.sensitive.length, predicted:detections.length, exact, covered, falsePositives:detections.length-exact, keepSpans:fixture.keep.length, keepHits, safeChars, changedSafeChars }
}
export function summarize(rows) {
  const totals=rows.reduce((a,r)=>{for(const [k,v] of Object.entries(r.metrics))a[k]=(a[k]||0)+v;return a},{})
  const ratio=(a,b)=>b?Number((a/b).toFixed(4)):null
  return {...totals, piiCoverageRecall:ratio(totals.covered,totals.expected), typedExactRecall:ratio(totals.exact,totals.expected), typedExactPrecision:ratio(totals.exact,totals.predicted), keepSpanFalsePositiveRate:ratio(totals.keepHits,totals.keepSpans), nonSensitiveCharacterPreservation:ratio(totals.safeChars-totals.changedSafeChars,totals.safeChars)}
}
