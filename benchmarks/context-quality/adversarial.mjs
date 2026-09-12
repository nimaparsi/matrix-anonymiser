// Additional safety probes, not an independent representative test set.
const entries = [
 ['role-place','The account holder is Czechia.','Czechia','PERSON'],
 ['role-month','The patient is May.','May','PERSON'],
 ['role-heading','The signatory is Summary.','Summary','PERSON'],
 ['personal-place','Contact: John Czechia','John Czechia','PERSON'],
 ['personal-standard-word','Contact: Alice Guidelines','Alice Guidelines','PERSON'],
 ['private-island','Address: 12 High Street, Isle of Man','12 High Street, Isle of Man','ADDRESS'],
 ['secret-place','password=Slovakia','Slovakia','API_KEY'],
 ['secret-heading','password=Accessibility','Accessibility','API_KEY'],
 ['mixed-service-email','Use WhatsApp to contact john@example.com.','john@example.com','EMAIL'],
 ['client-brand','Client: Vodafone','Vodafone','ORG'],
 ['emoji-name','🔒 Contact: José García','José García','PERSON'],
 ['surname-month','Signatory: John May','John May','PERSON'],
]
export default entries.map(([id,text,value,type])=>({id,policy:'safety',text,sensitive:[{start:text.indexOf(value),end:text.indexOf(value)+value.length,type,text:value}],orgPolicy:id === 'mixed-service-email' ? 'contextual' : 'strict',keep:id === 'mixed-service-email' ? [{start:0,end:12,type:'KEEP',text:'Use WhatsApp'}] : []}))
