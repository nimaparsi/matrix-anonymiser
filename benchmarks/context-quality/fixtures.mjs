// Synthetic, explicitly annotated cases. Offsets use JS UTF-16 code units.
const cases = []
function add(id, text, sensitive = [], keep = [], policy = 'common') {
  const span = ([value, type]) => {
    const start = text.indexOf(value)
    if (start < 0 || text.indexOf(value, start + 1) >= 0) throw Error(`Ambiguous fixture ${id}: ${value}`)
    return { start, end: start + value.length, type, text: value }
  }
  cases.push({ id, text, policy, sensitive: sensitive.map(span), keep: keep.map(value => span([value, 'KEEP'])) })
}
add('person-alone','John Smith',[['John Smith','PERSON']])
add('person-prose','Please ask John Smith to review the contract.',[['John Smith','PERSON']])
add('email','Contact john@example.com for the revised draft.',[['john@example.com','EMAIL']])
add('phone','Call +44 7700 900123 for an update.',[['+44 7700 900123','PHONE']])
for (const word of ['Czechia','Slovakia','Isle of Man','Accessibility','Summary','Data','Controls','Web Content Accessibility Guidelines']) add('standalone-'+word,word,[],[word])
add('countries-prose','Services are available in Czechia and Slovakia.',[],['Czechia','Slovakia'])
add('island-law','This agreement applies in the Isle of Man.',[],['Isle of Man'])
add('standard-prose','The Web Content Accessibility Guidelines apply.',[],['Web Content Accessibility Guidelines'])
add('headings','Accessibility\nSummary\nData\nControls',[],['Accessibility','Summary','Data','Controls'])
add('definitions','Accessibility means inclusive access. Summary means the overview. Data means information. Controls means safeguards.',[],['Accessibility','Summary','Data','Controls'])
add('contract-mixed','John Smith reviewed the Web Content Accessibility Guidelines for services in Czechia. Email john@example.com.',[['John Smith','PERSON'],['john@example.com','EMAIL']],['Web Content Accessibility Guidelines','Czechia'])
add('country-person-ambiguous','The account holder is Jordan.',[['Jordan','PERSON']])
add('month-person','Patient: May Lee',[['May Lee','PERSON']])
add('surname-country','Contact: John Slovakia',[['John Slovakia','PERSON']])
add('surname-heading','Signatory: Alice Summary',[['Alice Summary','PERSON']])
add('initials','Signatory: J. Smith',[['J. Smith','PERSON']])
add('non-ascii','Contact: José García',[['José García','PERSON']])
add('apostrophe','Contact: Sarah O\'Connor',[["Sarah O'Connor",'PERSON']])
add('unicode-offset','📄 Email john@example.com; John Smith signed.',[['john@example.com','EMAIL'],['John Smith','PERSON']])
add('fake-password','password=ExampleOnly_42!',[['ExampleOnly_42!','API_KEY']])
add('private-address','Address: 17 Bishopsgate, London EC2N 3AR',[['17 Bishopsgate, London EC2N 3AR','ADDRESS']])
for(const brand of ['Revolut','Vodafone','WhatsApp']) {
 add('public-'+brand,`We use ${brand} for messaging and payments.`,[],[brand],'contextual-org')
 add('private-'+brand,`Employer: ${brand}`,[[brand,'ORG']],[],'contextual-org')
 add('strict-'+brand,`Employer: ${brand}`,[[brand,'ORG']],[],'strict-org')
}
add('public-app-imperative','Use WhatsApp to contact support.',[],['Use WhatsApp'],'contextual-org')
export default cases
