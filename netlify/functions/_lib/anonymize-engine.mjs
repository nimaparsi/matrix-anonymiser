import { contextualDecision, enrichCandidate, protectedContexts, roleCandidates, validateModelCandidates } from './contextual-gate.mjs'
const SUPPORTED = new Set(['PERSON', 'EMAIL', 'PHONE', 'ADDRESS', 'ORG', 'DATE', 'URL', 'CONNECTION_STRING', 'IP_ADDRESS', 'USERNAME', 'COORDINATE', 'FILE_PATH', 'API_KEY', 'CRYPTO_WALLET', 'ANALYTICS_ID', 'CREDIT_CARD', 'GOVERNMENT_ID', 'BANK_ACCOUNT', 'PRIVATE_KEY', 'COMPANY_REGISTRATION_NUMBER', 'INVOICE_NUMBER', 'EMPLOYEE_ID', 'BOOKING_REFERENCE', 'TICKET_REFERENCE', 'ORDER_ID', 'TRANSACTION_ID'])
const PERSON_STOPWORDS = new Set([
  'The', 'A', 'An', 'And', 'But', 'Or', 'If', 'For', 'In', 'On', 'At', 'By', 'From', 'To', 'Of', 'With',
  'No', 'Yes', 'Every', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun',
  'Jan', 'Feb', 'Mar', 'Apr', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December',
  'Mr', 'Mrs', 'Ms', 'Dr', 'Prof', 'UK', 'UKVI', 'Home', 'Office', 'Visa', 'City', 'Street', 'Road', 'Square', 'Place', 'Via',
  'He', 'She', 'They', 'Them', 'His', 'Her', 'Hers', 'Their', 'Theirs', 'We', 'I', 'You', 'It', 'Its', 'Our', 'Ours',
  'Time', 'Person', 'Email', 'Phone', 'Address', 'Organisation', 'Organization', 'Date', 'URL', 'Website', 'Web',
  'Payment', 'Agreement', 'Invoice', 'Company', 'Consultant', 'Section', 'Signature', 'Background', 'Current', 'Employer'
].map((x) => x.toLowerCase()))
const PERSON_CONTEXT_VERBS = new Set([
  'emailed', 'called', 'met', 'contacted', 'messaged', 'spoke',
])
const PERSON_SUBJECT_VERBS = new Set([
  'is', 'was', 'has', 'had', 'works', 'worked', 'lives', 'lived', 'moved', 'joined', 'arrived', 'said', 'wrote',
])
const PERSON_REL_WORDS = new Set(['son', 'daughter', 'colleague', 'manager', 'supervisor', 'friend'])
const STREET_SUFFIXES = new Set(['road', 'lane', 'street', 'terrace', 'view', 'avenue', 'drive', 'close', 'way', 'court', 'square', 'place', 'plaza', 'boulevard', 'sq', 'pl', 'blvd'])
const STREET_PREFIX_WORDS = new Set(['via'])
const TECH_BLOCK_WORDS = new Set([
  'ai', 'ml', 'llm', 'genai', 'api',
  'data', 'cloud', 'security', 'platform', 'service', 'services', 'system', 'systems',
  'machine', 'learning', 'healthcare', 'financial', 'exfiltration', 'detection', 'response', 'prevention',
  'briefing', 'book',
])
const CTA_ACTION_WORDS = new Set([
  'open', 'view', 'read', 'copy', 'download', 'upload', 'submit', 'click', 'start', 'continue', 'try',
])
const ORG_HINT_WORDS = new Set([
  'lab', 'labs', 'research', 'initiative', 'alliance', 'group', 'institute', 'network',
  'foundation', 'university', 'bank', 'council', 'office', 'agency', 'department',
  'school', 'faculty', 'consulting', 'analytics', 'systems', 'instituto', 'manufacturing',
  'energy', 'urban', 'coastal', 'ecologic', 'future', 'horizon', 'growth',
  'teams', 'drive', 'jira', 'salesforce', 'nightfall', 'atlassian', 'microsoft', 'google', 'visaprep',
  'apple', 'visa', 'mastercard', 'paypal', 'stripe', 'american', 'express', 'amex', 'pay', 'square', 'adyen',
])
const ORG_SUFFIX_WORDS = new Set([
  'ltd', 'limited', 'inc', 'llc', 'corp', 'plc', 'llp', 'lp', 'ag', 'sa', 'nv', 'bv', 'sarl', 'pty', 'gmbh', 'pte', 'consulting', 'initiative', 'university', 'lab', 'labs',
  'research', 'alliance', 'group', 'institute', 'network', 'foundation', 'agency',
  'council', 'bank', 'office', 'department', 'school', 'faculty', 'systems', 'analytics', 'instituto', 'manufacturing',
])
const ORG_PREFIX_WORDS = new Set(['department', 'institute', 'school', 'faculty'])
const IGNORED_ENTITY_PREFIXES = [
  ['department', 'of'],
  ['school', 'of'],
  ['institute', 'of'],
  ['faculty', 'of'],
  ['centre', 'for'],
  ['center', 'for'],
]
const ORG_CONTEXT_WORDS = new Set([
  'at', 'in', 'from', 'via', 'with',
  'for', 'into', 'joined', 'joining',
  'works', 'worked', 'working',
  'employed', 'employment',
  'company', 'organisation', 'organization',
])
const FIELD_LABEL_WORDS = new Set(['person', 'email', 'phone', 'address', 'organisation', 'organization', 'date', 'url', 'website', 'web', 'ip', 'username', 'handle', 'coordinate', 'coordinates', 'path', 'filepath', 'slack', 'github', 'infrastructure', 'repositories', 'repository', 'repo', 'files', 'monitoring', 'meeting', 'schedule'])
const PROTECTED_JURISDICTION_REGEX = /\b(?:England and Wales|United Kingdom|United States|European Union|European Economic Area|EEA|EU|UK|USA)\b/gi
const NUMBERED_HEADING_REGEX = /^\s*\d+\.\s+[A-Z][A-Za-z\s]+\s*$/
const EXISTING_PLACEHOLDER_REGEX = /^\s*(?:[^\w\s]{0,3}\s*)?(?:Person|Organisation|Organization|Email|Phone|Location|Date|Web Address|Username|Connection String|API Key|Crypto Wallet|Analytics ID|Employee ID|Order ID|Booking Reference|Ticket Reference|Transaction ID|Company Registration Number|Payment Card Number)\s+\d+\s*$/i
const DISCOURSE_WORDS = new Set(['later', 'then', 'next', 'afterward', 'afterwards', 'meanwhile'])
const COMMON_CITY_WORDS = new Set([
  'london', 'manchester', 'birmingham', 'leeds', 'liverpool', 'bristol', 'sheffield',
  'cambridge', 'oxford', 'brighton', 'new', 'york', 'paris', 'berlin', 'tokyo',
])
const NON_PERSON_SINGLE_BLOCK = new Set([
  'apple', 'google', 'microsoft', 'openai', 'amazon', 'meta',
  'mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun',
  'jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec',
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
])
const NON_PERSON_NAME_WORDS = new Set([
  'mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun',
  'jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec',
  'employment', 'verification', 'document', 'role', 'product', 'designer', 'contact', 'number', 'personal', 'email',
  'payment', 'agreement', 'invoice', 'company', 'consultant', 'section', 'signature', 'background',
  'referral', 'letter',
  'european', 'union', 'economic', 'area', 'eea', 'eu', 'uk', 'states', 'state',
  'coordination', 'project', 'regional', 'sustainability', 'pilot', 'memo', 'incident', 'handover', 'observed', 'impacted', 'accounts', 'escalation', 'owner', 'reporter', 'time', 'ips', 'note', 'client', 'intake', 'form', 'prepared', 'contacts', 'meeting', 'review', 'infrastructure', 'climate',
  'urgent', 'subject', 'relevant', 'resources', 'internal', 'shared',
  'slack', 'monitoring', 'schedule', 'repository', 'repositories', 'file', 'files',
  'server', 'systems', 'data', 'strategy', 'director', 'united', 'kingdom',
  'senior', 'analyst', 'manager', 'engineer', 'officer', 'specialist', 'coordinator', 'associate', 'lead', 'head',
  'current', 'employer',
  'financial', 'centre', 'center', 'tower', 'building',
  'bill', 'reason', 'pay', 'method', 'auth', 'adult', 'social', 'care', 'precept', 'admin', 'unit',
  'band', 'property', 'reference', 'annual', 'charge', 'balance', 'brought', 'forward', 'period', 'payments',
  'received', 'issue', 'total', 'outstanding', 'instalment', 'instalments', 'debit', 'monthly', 'additional',
  'information', 'government', 'energy', 'bills', 'rebate', 'borough', 'authority', 'attributable', 'increase',
  'greater', 'house', 'save', 'mint', 'walk',
  'gp', 'test', 'tests', 'printed', 'requested', 'attached', 'returned', 'clinician', 'patient', 'record',
  'specimen', 'collected', 'battery', 'headers', 'indicator', 'follow', 'action', 'filing', 'comments',
  'abnormal', 'normal', 'appointment', 'doctor', 'nurse', 'full', 'blood', 'white', 'red', 'cell', 'below',
  'above', 'range', 'low', 'high', 'limit', 'haemoglobin', 'haematocrit', 'mean', 'volume', 'platelet',
  'neutrophil', 'lymphocyte', 'monocyte', 'eosinophil', 'basophil', 'textual', 'clinical', 'renal', 'function',
  'serum', 'sodium', 'potassium', 'creatinine', 'urea', 'protein', 'transferase', 'liver', 'ferritin', 'folate',
  'vitamin', 'diagnosis', 'hepatitis', 'surface', 'antigen', 'antibody', 'detected', 'infection', 'vaccinated',
  'immunisation', 'microscopy', 'reticulocyte', 'macrocytosis',
  'boarding', 'passenger', 'flight', 'seat', 'gate', 'zone', 'fare', 'sequence', 'pass',
  'hi', 'hello', 'dear', 'best', 'regards', 'report', 'summary',
])
const PERSON_CONNECTOR_WORDS = new Set(['and', 'or', 'for', 'of', 'the', 'to', 'from', 'at', 'on', 'in', 'by', 'with', 'as', 'into'])
const TABULAR_CONTEXT_HINT_WORDS = new Set([
  'account', 'number', 'tax', 'band', 'property', 'reference', 'charge', 'balance', 'payments', 'received',
  'period', 'instalment', 'instalments', 'due', 'outstanding', 'annual', 'admin', 'unit', 'invoice', 'total',
  'income', 'insurance', 'paye', 'payroll', 'increase', 'greater',
])
const CLINICAL_CONTEXT_WORDS = new Set([
  'specimen', 'collected', 'filed', 'battery', 'headers', 'result', 'results', 'indicator', 'follow-up', 'follow',
  'action', 'filing', 'comments', 'normal', 'abnormal', 'blood', 'count', 'serum', 'renal', 'liver', 'clinical',
  'information', 'haemoglobin', 'haematocrit', 'platelet', 'neutrophil', 'lymphocyte', 'monocyte', 'eosinophil',
  'basophil', 'hepatitis', 'antibody', 'antigen', 'bilirubin', 'ferritin', 'folate', 'vitamin', 'reticulocyte',
  'microscopy',
])
const COMMON_LOCATION_WORDS = new Set(['kingdom', 'france', 'spain', 'singapore', 'madrid', 'paris', 'london', 'manchester', 'oxford'])
const INLINE_WS_PATTERN = '[ \\t]+'
const NAME_SEGMENT_PATTERN = '[A-ZÀ-ÖØ-Ý][a-zà-öø-ÿ]+'
const NAME_CAMEL_PATTERN = `(?:${NAME_SEGMENT_PATTERN}(?:${NAME_SEGMENT_PATTERN})*|[A-ZÀ-ÖØ-Ý](?:${NAME_SEGMENT_PATTERN})+)`
const NAME_TOKEN_PATTERN = `(?:${NAME_CAMEL_PATTERN}|[A-ZÀ-ÖØ-Ý]['’]${NAME_SEGMENT_PATTERN})(?:[-'’]${NAME_SEGMENT_PATTERN})*`
const INITIAL_TOKEN_PATTERN = '[A-Z]\\.'
const INITIAL_OPTIONAL_DOT_PATTERN = '[A-Z]\\.?' 
const PERSON_FULL_NAME_PATTERN = `${NAME_TOKEN_PATTERN}(?:${INLINE_WS_PATTERN}${NAME_TOKEN_PATTERN}){1,2}`
const PERSON_DOUBLE_INITIAL_LAST_PATTERN = `[A-Z]\\.[A-Z]\\.${INLINE_WS_PATTERN}${NAME_TOKEN_PATTERN}`
const PERSON_INITIAL_LAST_PATTERN = `${INITIAL_OPTIONAL_DOT_PATTERN}${INLINE_WS_PATTERN}${NAME_TOKEN_PATTERN}`
const PERSON_FIRST_INITIAL_PATTERN = `${NAME_TOKEN_PATTERN}${INLINE_WS_PATTERN}${INITIAL_OPTIONAL_DOT_PATTERN}`
const PERSON_INITIAL_THREE_PATTERN = `${INITIAL_OPTIONAL_DOT_PATTERN}${INLINE_WS_PATTERN}${NAME_TOKEN_PATTERN}${INLINE_WS_PATTERN}${NAME_TOKEN_PATTERN}`
const ORG_WORD_PATTERN = "[A-ZÀ-ÖØ-Ý][A-Za-zÀ-ÖØ-öø-ÿ0-9&'’-]*"
const CITY_TOKEN_PATTERN = "[A-ZÀ-ÖØ-Ý][A-Za-zÀ-ÖØ-öø-ÿ'’-]+"
const ADDRESS_STREET_WORDS = '(?:Street|St|Road|Rd|Avenue|Ave|Lane|Ln|Drive|Dr|Close|Way|Terrace|Terr|Court|Ct|Place|Pl|Square|Sq|Plaza|Boulevard|Blvd|Parkway|Pkwy|Rue|Calle|Via|Strasse|Strada)'
const ADDRESS_CONNECTOR_WORDS = '(?:de|del|de la|du|des|di|da|la)'
const MONTH_NAME_PATTERN = '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)'
const MONTH_WORDS = new Set(['jan', 'january', 'feb', 'february', 'mar', 'march', 'apr', 'april', 'may', 'jun', 'june', 'jul', 'july', 'aug', 'august', 'sep', 'sept', 'september', 'oct', 'october', 'nov', 'november', 'dec', 'december'])
const TIME_CONTEXT_WORDS = new Set(['am', 'pm', 'gmt', 'utc', 'bst', 'cet', 'cest', 'est', 'edt', 'pst', 'pdt'])
const USERNAME_CONTEXT_BLOCK_WORDS = new Set(['thread', 'threads', 'message', 'messages', 'from', 'earlier', 'channel', 'channels', 'repo', 'repos', 'repository', 'repositories', 'issue', 'issues', 'commit', 'commits', 'notes', 'logs'])
const SECRET_CONTEXT_BLOCK_WORDS = new Set(['order', 'booking', 'ticket', 'invoice', 'case', 'transaction', 'employee', 'staff', 'personnel', 'reference', 'receipt', 'id', 'number', 'phone', 'mobile', 'host', 'ip', 'date', 'time', 'paye', 'nhs', 'tax', 'code'])
const INITIAL_TOKEN_REGEX = /^[A-Z]\.$/
const INITIAL_OPTIONAL_DOT_REGEX = new RegExp(`^${INITIAL_OPTIONAL_DOT_PATTERN}$`)
const INITIAL_NAME_PATTERN = `${INITIAL_OPTIONAL_DOT_PATTERN}${INLINE_WS_PATTERN}${NAME_TOKEN_PATTERN}`
const PERSON_REFERENCE_PATTERN = `(?:${PERSON_FULL_NAME_PATTERN}|${PERSON_DOUBLE_INITIAL_LAST_PATTERN}|${PERSON_INITIAL_THREE_PATTERN}|${PERSON_INITIAL_LAST_PATTERN}|${PERSON_FIRST_INITIAL_PATTERN})`
const PERSON_BOUNDARY_PATTERN = `(?=\\s|$|[),.;:"'”’])`
const STRUCTURED_PERSON_LABELS = new Set(['person', 'owner', 'candidate', 'signatory', 'customersignatory', 'vendorsignatory', 'partner', 'associate', 'tenantrepresentative', 'parentcontact', 'patient', 'applicant', 'student', 'assistant', 'contact', 'legalcontact', 'consultant', 'engineer', 'manager', 'director', 'supervisor', 'employee', 'founder', 'applicantname', 'name', 'preparedby', 'reporter', 'escalationowner', 'claimant', 'assignedadjuster', 'passenger', 'witness', 'attorney', 'beneficiary', 'nextofkin', 'accountholder', 'guardian', 'guest', 'customer', 'agent', 'policyholder', 'recipient', 'executor'])
const STRUCTURED_PERSON_LABELS_NORMALIZED = new Set(Array.from(STRUCTURED_PERSON_LABELS).map((label) => label.replace(/[^a-z0-9]+/g, '')))
const NAME_TOKEN_REGEX = new RegExp(`^${NAME_TOKEN_PATTERN}$`)
const PERSON_TITLE_REGEX = /^(?:Mr|Mrs|Ms|Dr|Prof)\.?\s+/
const PERSON_FULL_NAME_REGEX = new RegExp(`\\b(?:Mr|Mrs|Ms|Dr|Prof)\\.?${INLINE_WS_PATTERN}(?:${PERSON_FULL_NAME_PATTERN}|${PERSON_DOUBLE_INITIAL_LAST_PATTERN}|${PERSON_INITIAL_THREE_PATTERN}|${PERSON_INITIAL_LAST_PATTERN}|${PERSON_FIRST_INITIAL_PATTERN})${PERSON_BOUNDARY_PATTERN}|\\b(?:${PERSON_FULL_NAME_PATTERN}|${PERSON_DOUBLE_INITIAL_LAST_PATTERN}|${PERSON_INITIAL_THREE_PATTERN}|${PERSON_INITIAL_LAST_PATTERN}|${PERSON_FIRST_INITIAL_PATTERN})${PERSON_BOUNDARY_PATTERN}`, 'g')
const PERSON_SINGLE_NAME_REGEX = new RegExp(`\\b${NAME_TOKEN_PATTERN}\\b`, 'g')
const PHONE_VALUE_REGEX = /(?:\+?\d[\d\s().-]{7,}\d|\(\d{2,5}\)[\d\s.-]{5,}\d)/
const IPV4_VALUE_REGEX = /\b\d{1,3}(?:\.\d{1,3}){3}\b/
const IPV6_VALUE_REGEX = /(?<![0-9A-Fa-f:])(?:(?:[0-9A-Fa-f]{1,4}:){7}[0-9A-Fa-f]{1,4}|(?:[0-9A-Fa-f]{1,4}:){1,7}:|(?:[0-9A-Fa-f]{1,4}:){1,6}:[0-9A-Fa-f]{1,4}|(?:[0-9A-Fa-f]{1,4}:){1,5}(?::[0-9A-Fa-f]{1,4}){1,2}|(?:[0-9A-Fa-f]{1,4}:){1,4}(?::[0-9A-Fa-f]{1,4}){1,3}|(?:[0-9A-Fa-f]{1,4}:){1,3}(?::[0-9A-Fa-f]{1,4}){1,4}|(?:[0-9A-Fa-f]{1,4}:){1,2}(?::[0-9A-Fa-f]{1,4}){1,5}|[0-9A-Fa-f]{1,4}:(?:(?::[0-9A-Fa-f]{1,4}){1,6})|:(?:(?::[0-9A-Fa-f]{1,4}){1,7}|:))(?![0-9A-Fa-f:])/
const AT_USERNAME_REGEX = /(?<![\w/])@\w[\w.-]+\b/g
const LABELED_USERNAME_REGEX = /\b(?:github|gitlab|slack|discord|user(?:name)?|user[_ -]?id)(?:(?:\s+(?:username|user|id)\s*[:=]\s*|\s+(?:username|user|id)\s+|\s*[:=]\s*|\s+)(@?[a-z0-9][a-z0-9_.-]{2,})|\s+(@?[a-z0-9][a-z0-9_.-]{2,})(?=\s*(?:[,.;)\]\r\n]|$)))/gi
const FILE_PATH_REGEX = /(?<!https:)(?<!http:)\/(?:[^\s/]+\/)+[^\s/]*|\b(?:[A-Za-z0-9._-]+\/)+[A-Za-z0-9._-]+\.[A-Za-z0-9]{1,8}\b/g
const WINDOWS_FILE_PATH_REGEX = /\b[A-Z]:\\(?:[^\\\s]+\\)*[^\\\s]+\b/g
const UNC_FILE_PATH_REGEX = /\\\\[A-Za-z0-9._-]+\\(?:[^\\\s]+\\)*[^\\\s]+/g
const MAC_ADDRESS_REGEX = /\b(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b/g
const COORDINATE_DECIMAL_REGEX = /(?<![\d.])-?(?:[0-8]?\d(?:\.\d{3,})?|90(?:\.0{3,})?)\s*,\s*-?(?:1[0-7]\d(?:\.\d{3,})?|(?:\d?\d)(?:\.\d{3,})?|180(?:\.0{3,})?)(?![\d.])/g
const API_KEY_BASIC_REGEX = /\bBasic\s+([A-Za-z0-9+/]{16,}={0,2})(?![A-Za-z0-9+/=])/gi
const UK_SORT_CODE_REGEX = /\b(?:sort\s+code\s*[:#-]?\s*)(\d{2}[- ]?\d{2}[- ]?\d{2})\b/gi
const LABELED_BANK_ACCOUNT_REGEX = /\b(?:account\s+(?:number|no)|bank\s+account)\s*[:#-]?\s*(\d{8})\b/gi
const LABELED_GOVERNMENT_ID_REGEX = /\b(?:medical\s+record|mrn|frequent\s+flyer)(?:\s+(?:id|no|number))?\s*[:#-]?\s*((?=[A-Z0-9-]{6,24}\b)(?=[A-Z0-9-]*\d)[A-Z0-9]+(?:-[A-Z0-9]+)*)\b/gi
const VAT_NUMBER_REGEX = /\bVAT(?:\s+(?:no|number))?\s*[:#-]?\s*([A-Z]{2}[A-Z0-9]{8,12})\b/gi
const COORDINATE_REGEX = /\b\d{1,3}\.\d+\s*°?\s*[NS],\s*\d{1,3}\.\d+\s*°?\s*[EW]\b/gi
const API_KEY_OPENAI_REGEX = /\bsk-[A-Za-z0-9]{20,}\b/g
const API_KEY_AWS_REGEX = /\bAKIA[0-9A-Z]{16}\b/g
const API_KEY_GITHUB_REGEX = /\b(?:gh[pousr]_[A-Za-z0-9]{10,}|github_pat_[A-Za-z0-9_]{20,})\b/g
const API_KEY_GITLAB_REGEX = /\bglpat-[A-Za-z0-9_-]{20,}\b/g
const API_KEY_GOOGLE_REGEX = /\bAIza[0-9A-Za-z\-_]{31,35}\b/g
const API_KEY_SSH_PUBLIC_REGEX = /\b(?:ssh-ed25519|ssh-rsa|ecdsa-sha2-nistp256)\s+[A-Za-z0-9+/=]{20,}(?:\s+\S+)?/g
const API_KEY_JWT_REGEX = /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{2,}\.[A-Za-z0-9_-]{8,}\b/g
const API_KEY_BEARER_REGEX = /\bBearer\s+([A-Za-z0-9._-]{16,})\b/gi
const CRYPTO_WALLET_REGEX = /\b(?:0x[a-fA-F0-9]{40}|bc1[ac-hj-np-z02-9]{11,71}|[13][a-km-zA-HJ-NP-Z1-9]{25,34}|T[1-9A-HJ-NP-Za-km-z]{33}|r[1-9A-HJ-NP-Za-km-z]{24,34})\b/gi
const ANALYTICS_ID_REGEX = /\b(?:G-[A-Z0-9]{8,12}|UA-\d+-\d+|GA\d(?:\.\d+){2,}|(?:ios|android|web)-[A-Z0-9-]{6,})\b/gi
const HOSTNAME_REGEX = /(?<![@/])\b(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+(?:[A-Za-z]{2,}|internal|local|lan|corp|cluster|localhost)\b/g
const CONNECTION_STRING_REGEX = /\b[a-z][a-z0-9+.-]*:\/\/[^\s:@/]+:[^\s@/]+@(?:\[[0-9A-Fa-f:]+\]|[A-Za-z0-9.-]+)(?::\d+)?(?:\/[^\s]*)?/gi
const API_KEY_LABELED_REGEX = /\b(?:[A-Z0-9_]*(?:OPENAI_KEY|AWS_SECRET|DATABASE_TOKEN|GITHUB_TOKEN|API_KEY|SECRET|TOKEN|ACCESS_KEY)[A-Z0-9_]*)\s*=\s*(?:['"])?([^\s'"\n]+)(?:['"])?/gi
const PASSWORD_LABELED_REGEX = /\b(?:password|passwd|passphrase|pwd)\b\s*(?:=|:|is)\s*(?:['"])?([^\s'"\n]{8,})(?:['"])?/gi
const PASSWORD_PHRASE_REGEX = /\b(?:my\s+)?(?:password|passwd|passphrase|pwd)\b(?:\s+(?:is|=|:|->|token|value|here|baby))?\s+([^\s'"\n]{8,})/gi
const PASSWORD_TRAILING_REGEX = /\b([^\s'"\n]{8,})\s+(?:is|=|:|->)\s+(?:my\s+)?(?:password|passwd|passphrase|pwd)\b/gi
const API_KEY_STANDALONE_REGEX = /(?<![A-Za-z0-9._-])([A-Za-z0-9._-]{12,128})(?![A-Za-z0-9._-])/g
const BOOKING_REFERENCE_REGEX = /\b(?:booking(?:\s+(?:id|reference|ref))?|reservation|pnr)(?:\s+(?:number|id|ref(?:erence)?))?\s*[:#-]?\s*([A-Z0-9-]{5,20})\b/gi
const TICKET_REFERENCE_REGEX = /\b(?:(?:ticket|case|incident(?:\s+report)?|deposit)(?:\s+(?:number|reference|ref))?|e-?ticket(?:\s+(?:no|number))?)(?:\s+(?:number|id|no|ref(?:erence)?))?\s*[:#-]?\s*([A-Z0-9-]{5,24})\b/gi
const ORDER_ID_REGEX = /\b(?:order(?:\s+id)?|receipt(?:\s+id)?|case(?:\s+id)?|matter(?:\s+id)?|claim(?:\s+(?:id|no|number))?|lease(?:\s+reference)?|reference(?:\s+id)?|ref(?:\s+id)?|filing(?:\s+id)?|court(?:\s+filing(?:\s+id)?)?|policy(?:\s+(?:id|no|number))?)\s*[:#-]?\s*((?=[A-Z0-9-]{5,24}\b)(?=[A-Z0-9-]*\d)[A-Z0-9]+(?:-[A-Z0-9]+)+|(?=[A-Z0-9]{6,20}\b)(?=[A-Z0-9]*\d)[A-Z0-9]{6,20})\b/gi
const EMPLOYEE_ID_REGEX = /\b(?:employee(?:\s+(?:id|number))|staff(?:\s+(?:id|number))|personnel(?:\s+(?:id|number)))\s*[:#-]?\s*((?=[A-Z0-9-]*\d)[A-Z0-9]{2,12}(?:-[A-Z0-9]{1,12}){1,4}|(?=[A-Z0-9-]*\d)[A-Z0-9-]{4,20})\b/gi
const EMPLOYEE_ID_VALUE_REGEX = /^(?:(?=[A-Z0-9-]*\d)[A-Z0-9]{2,12}(?:-[A-Z0-9]{1,12}){1,4}|(?=[A-Z0-9-]*\d)[A-Z0-9-]{4,20})$/i
const TRANSACTION_ID_REGEX = /\b(?:transaction(?:\s+id)?|payment(?:\s+(?:id|ref(?:erence)?))?|charge(?:\s+id)?|alt\s+txn|txn)\s*[:#-]?\s*([A-Z0-9]{3,12}(?:-[A-Z0-9]{2,12}){1,4}|[A-Z0-9]{8,24})\b/gi
const TRANSACTION_ID_DIRECT_REGEX = /\b(?:ch|txn)_[A-Za-z0-9]+\b/g
const COMPANY_REGISTRATION_NUMBER_REGEX = /\b(?:Company\s+(?:No\.?|Number|Registration\s+(?:No\.?|Number))|GST(?:\s+Reg(?:istration)?\s+No)?|Registration(?:\s+No)?|Reg(?:istration)?\s+No)\s*[:#-]?\s*([A-Z0-9]{8,12})\b/gi
const INVOICE_NUMBER_REGEX = /\bINV-[A-Z0-9]+(?:-[A-Z0-9]+)*\b|\binvoice(?:\s+(?:no|number))?\s*(?:#|:)\s*([A-Z0-9]+(?:[-\/][A-Z0-9]+)*)\b/gi
const CREDIT_CARD_REGEX = /\b(?:\d[ -]*?){13,16}\b/g
const GOVERNMENT_ID_SSN_REGEX = /\b\d{3}-\d{2}-\d{4}\b/g
const GOVERNMENT_ID_UK_NI_REGEX = /\b[A-Z]{2}\d{6}[A-Z]\b/g
const GOVERNMENT_ID_NHS_REGEX = /\b(?:NHS(?:\s*(?:no|number|#))?\s*[:#-]?\s*)(\d{3}\s?\d{3}\s?\d{4})\b/gi
const GOVERNMENT_ID_PAYE_REGEX = /\b(?:Employer\s+PAYE\s+reference|PAYE\s+reference)\s*[:#-]?\s*([0-9]{3}\/[A-Z0-9]{1,10})\b/gi
const GOVERNMENT_ID_TAX_CODE_REGEX = /\bTax\s+code\s*[:#-]?\s*([A-Z0-9]{3,10})\b/gi
const BANK_ACCOUNT_IBAN_REGEX = /\b[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}\b/g
const PRIVATE_KEY_BLOCK_REGEX = /-----BEGIN (?:RSA )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA )?PRIVATE KEY-----/g
const PRIVATE_KEY_HEADER_REGEX = /-----BEGIN (?:RSA )?PRIVATE KEY-----/g
const CLINICAL_MEASUREMENT_REGEX = /\b(?:10\^\d+\/L|mmol\/L|umol\/L|g\/L|g\/dL|miu\/L|iu\/L|ng\/ml|mL\/min|fL|pg)\b/i

function isPersonStopword(token) {
  return PERSON_STOPWORDS.has(String(token || '').toLowerCase())
}

function normalizedWords(value) {
  return String(value || '')
    .replace(/[^A-Za-z0-9' -]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.toLowerCase())
}

function hasOrgHint(text) {
  return isOrgLikePhrase(text)
}

function isOrgLikePhrase(value) {
  const words = normalizedWords(value)
  if (words.length === 0) return false
  if (ORG_PREFIX_WORDS.has(words[0]) && words[1] === 'of') return true
  return words.some((word) => ORG_HINT_WORDS.has(word) || ORG_SUFFIX_WORDS.has(word))
}

function isIgnoredEntityPhrase(value) {
  const words = normalizedWords(value)
  return IGNORED_ENTITY_PREFIXES.some((prefix) => prefix.every((word, index) => words[index] === word))
}

function isStreetLikePhrase(value) {
  const words = normalizedWords(value)
  if (words.length === 0) return false
  if (STREET_PREFIX_WORDS.has(words[0])) return true
  return STREET_SUFFIXES.has(words[words.length - 1])
}

function isLikelyCodeIdentifier(value) {
  const candidate = String(value || '').trim().replace(/^[()[\]{}]+|[()[\]{}]+$/g, '')
  if (!candidate || /\s/.test(candidate)) return false
  if (/^X[A-Za-z0-9.]{2,8}$/.test(candidate)) return true
  if (/^[A-Za-z]{1,3}\d[A-Za-z0-9.]{1,8}$/.test(candidate)) return true
  if (candidate.includes('.') && /^[A-Za-z0-9.]{3,10}$/.test(candidate)) return true
  if (/^[A-Z0-9]{2,8}\.\.?$/.test(candidate)) return true
  return false
}

function isClinicalOrTabularLine(line) {
  const raw = String(line || '').trim()
  if (!raw) return false
  const lowered = raw.toLowerCase()
  const digitTokens = raw.match(/\b\d[\d,./:-]*\b/g) || []
  const hasMeasurement = CLINICAL_MEASUREMENT_REGEX.test(raw)
  const hasCode = /\([A-Za-z0-9.]{3,10}\)/.test(raw)
  const keywordHits = Array.from(CLINICAL_CONTEXT_WORDS).reduce((count, word) => (
    count + (lowered.includes(word) ? 1 : 0)
  ), 0)
  if (hasMeasurement && keywordHits >= 1) return true
  if (hasCode && keywordHits >= 1) return true
  if (digitTokens.length >= 3 && keywordHits >= 2) return true
  return false
}

function previousTokens(text, index, count = 3) {
  const words = text.slice(0, index).match(/[A-Za-z]+/g) || []
  return words.slice(-count).map((word) => word.toLowerCase())
}

function hasOrgPrefixContext(text, start) {
  const prev = previousTokens(text, start, 2)
  return prev.length === 2 && ORG_PREFIX_WORDS.has(prev[0]) && prev[1] === 'of'
}

function hasIgnoredEntityContext(text, start) {
  const prev = previousTokens(text, start, 2)
  return IGNORED_ENTITY_PREFIXES.some((prefix) => prefix.every((word, index) => prev[index] === word))
}

function stripPersonTitle(value) {
  return String(value || '').trim().replace(PERSON_TITLE_REGEX, '')
}

function normalizeEntityValue(type, value) {
  const base = type === 'PERSON' ? stripPersonTitle(value) : String(value || '')
  return base
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function isLikelyPhoneValue(value) {
  const candidate = String(value || '').trim()
  if (IPV4_VALUE_REGEX.test(candidate) || IPV6_VALUE_REGEX.test(candidate)) return false
  if ((/^\d{4}-\d{2}-\d{2}/.test(candidate) && candidate.length === 10) || (/^\d{1,2}-\d{1,2}-\d{2,4}/.test(candidate) && candidate.split("-").length === 3)) return false
  const yearGroups = candidate.match(/\d+/g) || []
  if (yearGroups.length >= 2 && yearGroups.every((group) => /^(?:19|20)\d{2}$/.test(group))) return false
  const digits = candidate.replace(/\D/g, '')
  return digits.length >= 8 && digits.length <= 15 && (digits.length >= 10 || candidate.includes('+') || /[\s.-]/.test(candidate))
}

function isApiKeyValue(value) {
  const candidate = String(value || '').trim()
  return /^sk-[A-Za-z0-9]{20,}$/.test(candidate)
    || /^AKIA[0-9A-Z]{16}$/.test(candidate)
    || /^(?:gh[pousr]_[A-Za-z0-9]{10,}|github_pat_[A-Za-z0-9_]{20,})$/.test(candidate)
    || /^glpat-[A-Za-z0-9_-]{20,}$/.test(candidate)
    || /^AIza[0-9A-Za-z\-_]{31,35}$/.test(candidate)
    || /^(?:ssh-ed25519|ssh-rsa|ecdsa-sha2-nistp256)\s+[A-Za-z0-9+/=]{20,}(?:\s+\S+)?$/.test(candidate)
    || /^eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{2,}\.[A-Za-z0-9_-]{8,}$/.test(candidate)
    || /^Bearer\s+[A-Za-z0-9._-]{16,}$/i.test(candidate)
    || /^Basic\s+[A-Za-z0-9+/]{16,}={0,2}$/i.test(candidate)
    || /^(?:password|passwd|passphrase|pwd)\s*(?:=|:|is)\s*[^\s]{8,}$/i.test(candidate)
    || /^(?:my\s+)?(?:password|passwd|passphrase|pwd)(?:\s+(?:is|=|:|->|token|value|here|baby))?\s+[^\s]{8,}$/i.test(candidate)
    || /^[^\s]{8,}\s+(?:is|=|:|->)\s+(?:my\s+)?(?:password|passwd|passphrase|pwd)$/i.test(candidate)
}

function isLikelyStandaloneSecret(text, start, end, value) {
  const candidate = String(value || '').trim().replace(/^[`'"()[\]{}<>]+|[`'"()[\]{}<>]+$/g, '')
  if (!candidate || candidate.length < 12 || candidate.length > 128) return false
  if (looksLikeExistingPlaceholder(candidate)) return false
  if (!/[A-Za-z]/.test(candidate) || !/\d/.test(candidate)) return false
  if (IPV4_VALUE_REGEX.test(candidate) || IPV6_VALUE_REGEX.test(candidate)) return false
  if (/^https?:\/\//i.test(candidate)) return false
  if (insideConnectionString(text, start, end)) return false
  if (isLikelyHostnameValue(candidate)) return false
  if (hasBookingOrOrderContext(text, start) || hasGovernmentIdContext(text, start)) return false
  if (SECRET_CONTEXT_BLOCK_WORDS.has(previousWord(text, start)) || new Set(["github", "gitlab", "slack", "discord", "username", "user"]).has(previousWord(text, start))) return false
  if (/^[A-Z0-9-]{8,24}$/.test(candidate)) return false

  const letters = (candidate.match(/[A-Za-z]/g) || []).length
  const digits = (candidate.match(/\d/g) || []).length
  const symbols = (candidate.match(/[^A-Za-z0-9]/g) || []).length
  if (symbols === 0 && (letters < 8 || digits < 2)) return false
  if (/^[a-z0-9]+$/.test(candidate) && digits < 3 && candidate.length < 16) return false
  return true
}

function isLikelyPasswordPhraseSecret(value) {
  const candidate = String(value || '').trim().replace(/^[`'"()[\]{}<>]+|[`'"()[\]{}<>]+$/g, '')
  if (!candidate || candidate.length < 8 || candidate.length > 128) return false
  if (/\s/.test(candidate)) return false
  if (looksLikeExistingPlaceholder(candidate)) return false
  if (!/[A-Za-z]/.test(candidate)) return false
  if (!/\d/.test(candidate)) return false
  return true
}

function isLikelyHostnameValue(value) {
  const candidate = String(value || '').trim().replace(/[.,;:]+$/g, '')
  if (!candidate || /[/@\\]/.test(candidate)) return false
  if (API_KEY_JWT_REGEX.test(candidate)) {
    API_KEY_JWT_REGEX.lastIndex = 0
    return false
  }
  API_KEY_JWT_REGEX.lastIndex = 0
  HOSTNAME_REGEX.lastIndex = 0
  if (!HOSTNAME_REGEX.test(candidate)) return false
  const labels = candidate.toLowerCase().split('.')
  if (labels.length < 2) return false
  const last = labels[labels.length - 1]
  const fileish = new Set(['txt', 'csv', 'json', 'md', 'log', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'png', 'jpg', 'jpeg', 'gif', 'zip', 'tar', 'gz'])
  if (fileish.has(last)) return false
  if (new Set(['internal', 'local', 'lan', 'corp', 'cluster', 'localhost']).has(last)) return true
  return labels.length >= 3 || labels.slice(0, -1).some((label) => label.includes('-') || /\d/.test(label))
}

function extractUrlCandidate(value) {
  const candidate = String(value || '').trim()
  const connection = candidate.match(CONNECTION_STRING_REGEX)
  CONNECTION_STRING_REGEX.lastIndex = 0
  if (connection) return connection[0]
  const url = candidate.match(/https?:\/\/[^\s"'<>]+/i)
  if (url) return url[0]
  HOSTNAME_REGEX.lastIndex = 0
  const host = HOSTNAME_REGEX.exec(candidate)
  if (host && isLikelyHostnameValue(host[0])) return host[0]
  return ''
}

function isProtectedRegionPhrase(value) {
  const raw = String(value || '').trim()
  const normalized = raw.replace(/[(),.;:\s]+/g, ' ').trim().replace(/\s+/g, ' ')
  PROTECTED_JURISDICTION_REGEX.lastIndex = 0
  const match = PROTECTED_JURISDICTION_REGEX.exec(normalized)
  PROTECTED_JURISDICTION_REGEX.lastIndex = 0
  if (match && match[0] === normalized) return true
  const parts = raw.split(',').map((part) => part.trim()).filter(Boolean)
  return parts.length > 1 && parts.every((part) => isProtectedRegionPhrase(part))
}

function extractApiKeyCandidate(value) {
  const candidate = String(value || '').trim()
  if (!candidate) return ''
  API_KEY_LABELED_REGEX.lastIndex = 0
  const labeled = API_KEY_LABELED_REGEX.exec(candidate)
  if (labeled) return labeled[1]
  PASSWORD_LABELED_REGEX.lastIndex = 0
  const passLabeled = PASSWORD_LABELED_REGEX.exec(candidate)
  if (passLabeled) return passLabeled[1]
  PASSWORD_PHRASE_REGEX.lastIndex = 0
  const passPhrase = PASSWORD_PHRASE_REGEX.exec(candidate)
  if (passPhrase) return passPhrase[1]
  PASSWORD_TRAILING_REGEX.lastIndex = 0
  const passTrailing = PASSWORD_TRAILING_REGEX.exec(candidate)
  if (passTrailing) return passTrailing[1]
  const direct = candidate.match(API_KEY_OPENAI_REGEX) || candidate.match(API_KEY_AWS_REGEX) || candidate.match(API_KEY_GITHUB_REGEX) || candidate.match(API_KEY_GITLAB_REGEX) || candidate.match(API_KEY_GOOGLE_REGEX)
    || candidate.match(API_KEY_SSH_PUBLIC_REGEX)
    || candidate.match(API_KEY_JWT_REGEX)
  if (direct) return direct[0]
  API_KEY_BEARER_REGEX.lastIndex = 0
  const bearer = API_KEY_BEARER_REGEX.exec(candidate)
  return bearer ? bearer[1] : ''
}

function isAddressFalsePositive(text, start, value) {
  const candidate = String(value || '').trim()
  const hasAddressSignal = () => {
    if (!candidate) return false
    const street = new RegExp(`\\b(?:${ADDRESS_STREET_WORDS})\\b`, 'i')
    if (street.test(candidate)) return true
    if (/\b(?:tower|suite|floor|level|unit|block)\b|#\s*\d{1,3}-\d{2}\b/i.test(candidate)) return true
    const country = new RegExp(`\\b(?:Singapore|United${INLINE_WS_PATTERN}Kingdom|UK|England${INLINE_WS_PATTERN}and${INLINE_WS_PATTERN}Wales|France|Spain|Germany|Italy|Netherlands|Portugal|United${INLINE_WS_PATTERN}States|USA|European${INLINE_WS_PATTERN}Union)\\b`, 'i')
    if (country.test(candidate)) return true
    if (/\b[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b/.test(candidate)) return true
    if (/\b\d{4,6}\b/.test(candidate)) return true
    const shortNumbered = new RegExp(`^\\d{1,5}[A-Za-z]?(?:${INLINE_WS_PATTERN}${CITY_TOKEN_PATTERN}){1,4}(?:,\\s*${CITY_TOKEN_PATTERN}(?:${INLINE_WS_PATTERN}${CITY_TOKEN_PATTERN}){0,2})?$`)
    if (shortNumbered.test(candidate)) return true
    const prefixedStreet = new RegExp(`^(?:Via|Rue|Calle|Strasse|Strada)${INLINE_WS_PATTERN}${CITY_TOKEN_PATTERN}(?:${INLINE_WS_PATTERN}${CITY_TOKEN_PATTERN}){0,3}$`, 'i')
    if (prefixedStreet.test(candidate)) return true
    return false
  }
  if (!hasAddressSignal()) return true
  if (start > 0 && ['.', '/', ':'].includes(text[start - 1]) && /^\d{1,2}\b/.test(candidate)) return true
  const words = normalizedWords(value)
  if (words.length === 0) return false
  const firstNumberMatch = candidate.match(/^\s*(\d{1,5})\b/)
  if (firstNumberMatch) {
    const numberText = firstNumberMatch[1]
    const numberValue = Number(numberText)
    if (numberText.length === 4 && numberValue >= 1900 && numberValue <= 2100) return true
    if (
      numberValue < 20
      && !new RegExp(`\\b(?:${ADDRESS_STREET_WORDS})\\b`, 'i').test(candidate)
      && !/\b[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b/.test(candidate)
      && !candidate.includes(',')
    ) {
      return true
    }
  }
  const drName = new RegExp(`^\\s*Dr\\.?${INLINE_WS_PATTERN}${NAME_TOKEN_PATTERN}(?:${INLINE_WS_PATTERN}${NAME_TOKEN_PATTERN}){0,2}(?:\\s|$)`)
  if (drName.test(candidate) && !/\d/.test(candidate)) return true
  if (words[0].length <= 2 && start > 0 && text[start - 1] === ':') return true
  if ((words.length === 2 || words.length === 3) && /^\d+$/.test(words[0]) && MONTH_WORDS.has(words[1])) {
    return words.length === 2 || /^\d+$/.test(words[2])
  }
  if (/^\d+$/.test(words[0]) && words.slice(1).every((word) => TIME_CONTEXT_WORDS.has(word))) return true
  if (words.some((word) => TABULAR_CONTEXT_HINT_WORDS.has(word))) {
    if (!new RegExp(`\\b(?:${ADDRESS_STREET_WORDS})\\b`, 'i').test(candidate) && !candidate.includes(',')) {
      return true
    }
  }
  const streetTokens = candidate.match(new RegExp(`\\b(?:${ADDRESS_STREET_WORDS})\\b`, 'gi')) || []
  if (/\b(?:or|and)\b/i.test(candidate) && streetTokens.length >= 2) return true
  return false
}

function hasBookingOrOrderContext(text, start) {
  const prefix = String(text || '').slice(0, start)
  const lineStart = prefix.lastIndexOf('\n') + 1
  const linePrefix = prefix.slice(lineStart)
  if (/\b(?:order(?:\s+id)?|receipt(?:\s+id)?|case(?:\s+id)?|reference(?:\s+id)?|ref(?:\s+id)?|filing(?:\s+id)?|court(?:\s+filing(?:\s+id)?)?|booking(?:\s+(?:id|reference|ref))?|ticket(?:\s+(?:number|reference))?|reservation|pnr|transaction(?:\s+id)?|payment(?:\s+id)?|employee(?:\s+(?:id|number))?|staff(?:\s+(?:id|number))?|personnel(?:\s+(?:id|number))?)\b/i.test(linePrefix)) {
    return true
  }
  return /\b(?:order(?:\s+id)?|receipt(?:\s+id)?|case(?:\s+id)?|reference(?:\s+id)?|ref(?:\s+id)?|filing(?:\s+id)?|court(?:\s+filing(?:\s+id)?)?|booking(?:\s+(?:id|reference|ref))?|ticket(?:\s+(?:number|reference))?|reservation|pnr|transaction(?:\s+id)?|payment(?:\s+id)?|employee(?:\s+(?:id|number))?|staff(?:\s+(?:id|number))?|personnel(?:\s+(?:id|number))?)\s+$/i.test(prefix)
}

function hasGovernmentIdContext(text, start) {
  const prefix = String(text || '').slice(0, start)
  const lineStart = prefix.lastIndexOf('\n') + 1
  const linePrefix = prefix.slice(lineStart)
  if (/\b(?:nhs(?:\s*(?:no|number|#))?|paye(?:\s+reference)?|tax\s+code|ssn|national\s+insurance|ni)\b/i.test(linePrefix)) {
    return true
  }
  return /\b(?:nhs(?:\s*(?:no|number|#))?|paye(?:\s+reference)?|tax\s+code|ssn|national\s+insurance|ni)\s+$/i.test(prefix)
}

function insideExistingToken(text, start, end) {
  const tokenStart = text.lastIndexOf('[', start)
  const tokenEnd = text.indexOf(']', start)
  return tokenStart !== -1 && tokenEnd !== -1 && tokenStart <= start && end <= tokenEnd
}

function looksLikeExistingPlaceholder(value) {
  return EXISTING_PLACEHOLDER_REGEX.test(String(value || '').trim())
}

function insideFilePath(text, start, end) {
  const patterns = [FILE_PATH_REGEX, WINDOWS_FILE_PATH_REGEX, UNC_FILE_PATH_REGEX]
  for (const pattern of patterns) {
    pattern.lastIndex = 0
    let match
    while ((match = pattern.exec(text)) !== null) {
      if (match.index <= start && end <= match.index + match[0].length) return true
    }
  }
  return false
}

function insideConnectionString(text, start, end) {
  CONNECTION_STRING_REGEX.lastIndex = 0
  let match
  while ((match = CONNECTION_STRING_REGEX.exec(text)) !== null) {
    if (match.index <= start && end <= match.index + match[0].length) return true
  }
  return false
}

function passesLuhn(value) {
  const digits = String(value || '').replace(/\D/g, '')
  if (digits.length < 13 || digits.length > 16) return false
  let total = 0
  const parity = digits.length % 2
  for (let i = 0; i < digits.length; i += 1) {
    let num = Number(digits[i])
    if (i % 2 === parity) {
      num *= 2
      if (num > 9) num -= 9
    }
    total += num
  }
  return total % 10 === 0
}

function getLineAt(text, index) {
  const safe = Math.min(Math.max(index, 0), Math.max(text.length - 1, 0))
  let start = safe
  let end = safe
  while (start > 0 && text[start - 1] !== '\n') start -= 1
  while (end < text.length && text[end] !== '\n') end += 1
  return text.slice(start, end)
}

function isNonPersonStructuredValueContext(text, index) {
  const safe = Math.min(Math.max(index, 0), Math.max(text.length - 1, 0))
  let lineStart = safe
  while (lineStart > 0 && text[lineStart - 1] !== '\n') lineStart -= 1
  const prefix = text.slice(lineStart, safe)
  const match = prefix.match(/^\s*([A-Za-z][A-Za-z0-9 _/-]{1,64})\s*:\s*$/)
  if (!match) return false
  const normalized = match[1].toLowerCase().replace(/[^a-z0-9]+/g, '')
  return normalized.length > 0 && !STRUCTURED_PERSON_LABELS_NORMALIZED.has(normalized)
}

function isPersonStructuredValueContext(text, index) {
  const safe = Math.min(Math.max(index, 0), Math.max(text.length - 1, 0))
  let lineStart = safe
  while (lineStart > 0 && text[lineStart - 1] !== '\n') lineStart -= 1
  const prefix = text.slice(lineStart, safe)
  const match = prefix.match(/^\s*([A-Za-z][A-Za-z0-9 _/-]{1,64})\s*:\s*$/)
  if (!match) return false
  const normalized = match[1].toLowerCase().replace(/[^a-z0-9]+/g, '')
  return normalized.length > 0 && STRUCTURED_PERSON_LABELS_NORMALIZED.has(normalized)
}

function isTabularContextNearSpan(text, start, end) {
  const left = Math.max(0, start - 48)
  const right = Math.min(text.length, end + 64)
  const window = text.slice(left, right)
  const lowered = window.toLowerCase()
  const digitTokens = window.match(/\b\d[\d,./-]*\b/g) || []
  const hasCurrency = /[£$€]/.test(window)
  const hasPercent = window.includes('%')
  const hasHint = Array.from(TABULAR_CONTEXT_HINT_WORDS).some((word) => lowered.includes(word))
  if (hasCurrency && digitTokens.length >= 1) return true
  if (hasPercent && digitTokens.length >= 2) return true
  if (hasHint && digitTokens.length >= 2) return true
  return false
}

function isLikelyHeadingLine(line) {
  const trimmed = String(line || '').trim()
  if (!trimmed) return false
  if (NUMBERED_HEADING_REGEX.test(trimmed)) return true
  const normalized = trimmed
    .replace(/^(?:subject|title)\s*:\s*/i, '')
    .replace(/[–—-]/g, ' ')
    .trim()
  if (!normalized || normalized.length > 140) return false
  if (/[.!?]/.test(normalized)) return false
  const words = normalized.split(/\s+/).filter(Boolean)
  if (words.length < 2 || words.length > 12) return false
  if (['hi', 'hello', 'dear'].includes(words[0].toLowerCase())) return false
  const titleLike = words.filter((w) => /^[A-Z][A-Za-z0-9&'+-]*$/.test(w)).length
  const ratio = titleLike / words.length
  return (ratio >= 0.75 && words.length >= 4) || (ratio >= 0.9 && words.length >= 3)
}

function isProtectedHeadingLine(text, index) {
  return NUMBERED_HEADING_REGEX.test(getLineAt(text, index).trim())
}

function intersectsLocked(start, end, locked = []) {
  return locked.some((span) => !(end <= span.start || start >= span.end))
}

function nextWordAfter(text, endIdx) {
  const tail = text.slice(endIdx)
  const m = tail.match(/^\s+([A-Za-z]+)/)
  return m ? m[1].toLowerCase() : ''
}

function hasImmediateCapitalizedNextWord(text, endIdx) {
  const tail = text.slice(endIdx)
  return new RegExp(`^\\s+${NAME_TOKEN_PATTERN}\\b`).test(tail)
}

function hasLegalCaseContext(text, startIdx) {
  const prefix = String(text || '').slice(0, startIdx)
  const lineStart = prefix.lastIndexOf('\n') + 1
  const linePrefix = prefix.slice(lineStart)
  return /\b(?:v\.|vs\.?|versus)\s*$/i.test(linePrefix)
}

function isPersonCandidateValid(text, start, end, token) {
  if (!token || token.length < 3) return false
  const lowered = token.toLowerCase()
  const isStructuredPerson = isPersonStructuredValueContext(text, start)
  const prev = previousWord(text, start)
  const isGreetingContext = ['dear', 'hi', 'hello'].includes(prev)
  if (isPersonStopword(token)) return false
  if (NON_PERSON_NAME_WORDS.has(lowered)) return false
  if (COMMON_CITY_WORDS.has(lowered)) return false
  if (NON_PERSON_SINGLE_BLOCK.has(lowered)) return false
  if (TECH_BLOCK_WORDS.has(lowered)) return false
  if (ORG_HINT_WORDS.has(lowered)) return false
  if (ORG_SUFFIX_WORDS.has(lowered)) return false
  if (STREET_PREFIX_WORDS.has(lowered)) return false
  if (!NAME_TOKEN_REGEX.test(token)) return false
  const next = nextWordAfter(text, end)
  if (hasLegalCaseContext(text, start) && !isStructuredPerson) return false
  if (STREET_SUFFIXES.has(next)) return false
  if (ORG_HINT_WORDS.has(next)) return false
  if (ORG_SUFFIX_WORDS.has(next)) return false
  if (TECH_BLOCK_WORDS.has(next)) return false
  if (hasIgnoredEntityContext(text, start)) return false
  if (hasOrgPrefixContext(text, start)) return false
  const line = getLineAt(text, start)
  if (isLikelyHeadingLine(line)) return false
  if (isNonPersonStructuredValueContext(text, start)) return false
  if (isTabularContextNearSpan(text, start, end) && !isStructuredPerson) return false
  if (isClinicalOrTabularLine(line) && !isStructuredPerson && !isGreetingContext) return false
  return true
}

function isPersonFullNameCandidateValid(text, start, end, phrase) {
  const cleaned = stripPersonTitle(phrase).replace(/\s+/g, ' ')
  const parts = cleaned.split(' ')
  if (parts.length < 2 || parts.length > 3) return false

  const first = parts[0]
  const last = parts[parts.length - 1]
  const middle = parts.slice(1, -1)
  const hasExplicitTitle = /^(?:Mr|Mrs|Ms|Dr|Prof)\.?\s+/i.test(String(phrase || '').trim())
  const isStructuredPerson = isPersonStructuredValueContext(text, start)
  const prev = previousWord(text, start)
  const isGreetingContext = ['dear', 'hi', 'hello'].includes(prev)
  const firstOk = NAME_TOKEN_REGEX.test(first) || INITIAL_OPTIONAL_DOT_REGEX.test(first) || /^[A-Z]\.[A-Z]\.$/.test(first)
  const lastOk = NAME_TOKEN_REGEX.test(last) || (parts.length === 2 && INITIAL_OPTIONAL_DOT_REGEX.test(last))
  if (!firstOk || !lastOk) return false
  if (parts.length === 3 && !middle.every((part) => NAME_TOKEN_REGEX.test(part))) return false

  if (parts.some((part) => part.replace(/\.$/, '').length === 1 && !part.endsWith('.'))) {
    if (!isGreetingContext && !isStructuredPerson) return false
  }
  const loweredParts = parts.map((part) => part.toLowerCase().replace(/\.$/, ''))
  const firstLower = loweredParts[0]
  const lastLower = loweredParts[loweredParts.length - 1]
  if (loweredParts.some((part) => PERSON_CONNECTOR_WORDS.has(part))) return false
  if (loweredParts.some((part) => CLINICAL_CONTEXT_WORDS.has(part))) return false
  if (loweredParts.some((part) => NON_PERSON_NAME_WORDS.has(part))) return false
  if (COMMON_LOCATION_WORDS.has(firstLower) || COMMON_LOCATION_WORDS.has(lastLower)) return false
  if (parts.some((part) => isPersonStopword(part))) return false
  if (CTA_ACTION_WORDS.has(firstLower)) return false
  if (DISCOURSE_WORDS.has(firstLower) || DISCOURSE_WORDS.has(lastLower)) return false
  if (loweredParts.some((part) => TECH_BLOCK_WORDS.has(part))) return false
  if (loweredParts.some((part) => ORG_HINT_WORDS.has(part) || ORG_SUFFIX_WORDS.has(part))) return false
  if (STREET_PREFIX_WORDS.has(firstLower)) return false
  if (isStreetLikePhrase(cleaned)) return false
  if (hasIgnoredEntityContext(text, start)) return false
  if (hasOrgPrefixContext(text, start)) return false
  const next = nextWordAfter(text, end)
  if (hasLegalCaseContext(text, start) && !isStructuredPerson) return false
  if (ORG_SUFFIX_WORDS.has(next)) return false
  const line = getLineAt(text, start)
  const lineTrimmed = line.trim().replace(/\s+/g, ' ')
  if (isLikelyHeadingLine(line) && lineTrimmed !== cleaned && !hasExplicitTitle) return false
  if (isNonPersonStructuredValueContext(text, start)) return false
  if (isTabularContextNearSpan(text, start, end) && !isStructuredPerson && !hasExplicitTitle) return false
  if (isClinicalOrTabularLine(line) && !isStructuredPerson && !hasExplicitTitle && !isGreetingContext) return false
  if (['house', 'tower', 'building', 'centre', 'center'].includes(lastLower) && /^\s*,\s*\d{1,5}\b/.test(text.slice(end))) return false
  return true
}

function hasTransportLocationContext(text, start, end) {
  const prefix = text.slice(Math.max(0, start - 100), start)
  const suffix = text.slice(end, Math.min(text.length, end + 24))
  if (/\b(?:FROM|TO)\s+$/i.test(prefix) && /^\s+[A-Z]{3}\b/.test(suffix)) return true
  return /\bTrip\s+overview\b[^\n]{0,80}$/i.test(prefix) && /^\s+\d{1,2}:\d{2}\b/.test(suffix)
}

function isPersonSpanValid(text, start, end, phrase) {
  const cleaned = stripPersonTitle(phrase).trim()
  if (!cleaned) return false
  if (isLikelyCodeIdentifier(cleaned)) return false
  if (hasTransportLocationContext(text, start, end)) return false
  if (cleaned.includes(' ')) return isPersonFullNameCandidateValid(text, start, end, phrase)
  return isPersonCandidateValid(text, start, end, cleaned)
}

function personSignature(cleaned) {
  const parts = String(cleaned || '').split(/\s+/).filter(Boolean)
  if (parts.length === 2 && /^[A-Z]\.[A-Z]\.$/.test(parts[0]) && NAME_TOKEN_REGEX.test(parts[1])) {
    return { kind: 'double_initial_last', initials: parts[0].toLowerCase(), last: parts[1].toLowerCase() }
  }
  if (parts.length === 2) {
    const [first, last] = parts
    if (NAME_TOKEN_REGEX.test(first) && NAME_TOKEN_REGEX.test(last)) {
      return { kind: 'full', first: first.toLowerCase(), last: last.toLowerCase() }
    }
    if (INITIAL_OPTIONAL_DOT_REGEX.test(first) && NAME_TOKEN_REGEX.test(last)) {
      return { kind: 'initial_last', firstInitial: first[0].toLowerCase(), last: last.toLowerCase() }
    }
    if (NAME_TOKEN_REGEX.test(first) && INITIAL_OPTIONAL_DOT_REGEX.test(last)) {
      return { kind: 'first_initial', first: first.toLowerCase(), lastInitial: last[0].toLowerCase() }
    }
    return null
  }
  if (parts.length === 3 && parts.every((part) => NAME_TOKEN_REGEX.test(part))) {
    return { kind: 'full', first: parts[0].toLowerCase(), last: parts[2].toLowerCase() }
  }
  if (parts.length === 3 && INITIAL_OPTIONAL_DOT_REGEX.test(parts[0]) && parts.slice(1).every((part) => NAME_TOKEN_REGEX.test(part))) {
    return { kind: 'full', first: parts[0][0].toLowerCase(), last: parts[2].toLowerCase() }
  }
  return null
}

function isAllCapsPersonName(value) {
  const parts = stripPersonTitle(String(value || "")).trim().split(/\s+/).filter(Boolean)
  if (parts.length < 2 || parts.length > 4) return false
  if (parts.some((part) => NON_PERSON_NAME_WORDS.has(part.toLowerCase()))) return false
  return parts.every((part) => /^[A-ZÀ-ÖØ-Þ][A-ZÀ-ÖØ-Þ\x27’\-]{1,}$/.test(part))
}

const REGEX = {
  EMAIL: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  API_KEY_OPENAI: /\bsk-[A-Za-z0-9]{20,}\b/g,
  API_KEY_AWS: /\bAKIA[0-9A-Z]{16}\b/g,
  API_KEY_GITHUB: /\b(?:gh[pousr]_[A-Za-z0-9]{10,}|github_pat_[A-Za-z0-9_]{20,})\b/g,
  API_KEY_GITLAB: /\bglpat-[A-Za-z0-9_-]{20,}\b/g,
  API_KEY_GOOGLE: /\bAIza[0-9A-Za-z\-_]{31,35}\b/g,
  API_KEY_SSH_PUBLIC: /\b(?:ssh-ed25519|ssh-rsa|ecdsa-sha2-nistp256)\s+[A-Za-z0-9+/=]{20,}(?:\s+\S+)?/g,
  API_KEY_JWT: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{2,}\.[A-Za-z0-9_-]{8,}\b/g,
  API_KEY_BEARER: /\bBearer\s+([A-Za-z0-9._-]{16,})\b/gi,
  API_KEY_BASIC: API_KEY_BASIC_REGEX,
  CRYPTO_WALLET: /\b(?:0x[a-fA-F0-9]{40}|bc1[ac-hj-np-z02-9]{11,71}|[13][a-km-zA-HJ-NP-Z1-9]{25,34}|T[1-9A-HJ-NP-Za-km-z]{33}|r[1-9A-HJ-NP-Za-km-z]{24,34})\b/gi,
  ANALYTICS_ID: /\b(?:G-[A-Z0-9]{8,12}|UA-\d+-\d+|GA\d(?:\.\d+){2,}|(?:ios|android|web)-[A-Z0-9-]{6,})\b/gi,
  CONNECTION_STRING: /\b[a-z][a-z0-9+.-]*:\/\/[^\s:@/]+:[^\s@/]+@(?:\[[0-9A-Fa-f:]+\]|[A-Za-z0-9.-]+)(?::\d+)?(?:\/[^\s]*)?/gi,
  URL_HOSTNAME: /(?<![@/])\b(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+(?:[A-Za-z]{2,}|internal|local|lan|corp|cluster|localhost)\b/g,
  API_KEY_LABELED: /\b(?:[A-Z0-9_]*(?:OPENAI_KEY|AWS_SECRET|DATABASE_TOKEN|GITHUB_TOKEN|API_KEY|SECRET|TOKEN|ACCESS_KEY)[A-Z0-9_]*)\s*=\s*(?:['"])?([^\s'"\n]+)(?:['"])?/gi,
  PASSWORD_LABELED: /\b(?:password|passwd|passphrase|pwd)\b\s*(?:=|:|is)\s*(?:['"])?([^\s'"\n]{8,})(?:['"])?/gi,
  PASSWORD_PHRASE: /\b(?:my\s+)?(?:password|passwd|passphrase|pwd)\b(?:\s+(?:is|=|:|->|token|value|here|baby))?\s+([^\s'"\n]{8,})/gi,
  PASSWORD_TRAILING: /\b([^\s'"\n]{8,})\s+(?:is|=|:|->)\s+(?:my\s+)?(?:password|passwd|passphrase|pwd)\b/gi,
  API_KEY_STANDALONE: /(?<![A-Za-z0-9._-])([A-Za-z0-9._-]{12,128})(?![A-Za-z0-9._-])/g,
  INVOICE_NUMBER: /\bINV-[A-Z0-9]+(?:-[A-Z0-9]+)*\b|\binvoice(?:\s+(?:no|number))?\s*(?:#|:)\s*([A-Z0-9]+(?:[-\/][A-Z0-9]+)*)\b/gi,
  BOOKING_REFERENCE: /\b(?:booking(?:\s+(?:id|reference|ref))?|reservation|pnr)(?:\s+(?:number|id|ref(?:erence)?))?\s*[:#-]?\s*([A-Z0-9-]{5,20})\b/gi,
  TICKET_REFERENCE: /\b(?:(?:ticket|case|incident(?:\s+report)?|deposit)(?:\s+(?:number|reference|ref))?|e-?ticket(?:\s+(?:no|number))?)(?:\s+(?:number|id|no|ref(?:erence)?))?\s*[:#-]?\s*([A-Z0-9-]{5,24})\b/gi,
  ORDER_ID: /\b(?:order(?:\s+id)?|receipt(?:\s+id)?|case(?:\s+id)?|matter(?:\s+id)?|claim(?:\s+(?:id|no|number))?|lease(?:\s+reference)?|reference(?:\s+id)?|ref(?:\s+id)?|filing(?:\s+id)?|court(?:\s+filing(?:\s+id)?)?|policy(?:\s+(?:id|no|number))?)\s*[:#-]?\s*((?=[A-Z0-9-]{5,24}\b)(?=[A-Z0-9-]*\d)[A-Z0-9]+(?:-[A-Z0-9]+)+|(?=[A-Z0-9]{6,20}\b)(?=[A-Z0-9]*\d)[A-Z0-9]{6,20})\b/gi,
  EMPLOYEE_ID: /\b(?:employee(?:\s+(?:id|number))|staff(?:\s+(?:id|number))|personnel(?:\s+(?:id|number)))\s*[:#-]?\s*((?=[A-Z0-9-]*\d)[A-Z0-9]{2,12}(?:-[A-Z0-9]{1,12}){1,4}|(?=[A-Z0-9-]*\d)[A-Z0-9-]{4,20})\b/gi,
  TRANSACTION_ID: /\b(?:transaction(?:\s+id)?|payment(?:\s+(?:id|ref(?:erence)?))?|charge(?:\s+id)?|alt\s+txn|txn)\s*[:#-]?\s*([A-Z0-9]{3,12}(?:-[A-Z0-9]{2,12}){1,4}|[A-Z0-9]{8,24})\b/gi,
  TRANSACTION_ID_DIRECT: /\b(?:ch|txn)_[A-Za-z0-9]+\b/g,
  COMPANY_REGISTRATION_NUMBER: /\b(?:Company\s+(?:No\.?|Number|Registration\s+(?:No\.?|Number))|GST(?:\s+Reg(?:istration)?\s+No)?|Registration(?:\s+No)?|Reg(?:istration)?\s+No)\s*[:#-]?\s*([A-Z0-9]{8,12})\b/gi,
  PRIVATE_KEY_BLOCK: /-----BEGIN (?:RSA )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA )?PRIVATE KEY-----/g,
  PRIVATE_KEY_HEADER: /-----BEGIN (?:RSA )?PRIVATE KEY-----/g,
  CREDIT_CARD: /\b(?:\d[ -]*?){13,16}\b/g,
  GOVERNMENT_ID_SSN: /\b\d{3}-\d{2}-\d{4}\b/g,
  GOVERNMENT_ID_UK_NI: /\b[A-Z]{2}\d{6}[A-Z]\b/g,
  GOVERNMENT_ID_NHS: /\b(?:NHS(?:\s*(?:no|number|#))?\s*[:#-]?\s*)(\d{3}\s?\d{3}\s?\d{4})\b/gi,
  GOVERNMENT_ID_PAYE: /\b(?:Employer\s+PAYE\s+reference|PAYE\s+reference)\s*[:#-]?\s*([0-9]{3}\/[A-Z0-9]{1,10})\b/gi,
  GOVERNMENT_ID_TAX_CODE: /\bTax\s+code\s*[:#-]?\s*([A-Z0-9]{3,10})\b/gi,
  GOVERNMENT_ID_LABELED: LABELED_GOVERNMENT_ID_REGEX,
  BANK_ACCOUNT_SORT_CODE: UK_SORT_CODE_REGEX,
  BANK_ACCOUNT_LABELED: LABELED_BANK_ACCOUNT_REGEX,
  VAT_NUMBER: VAT_NUMBER_REGEX,
  BANK_ACCOUNT_IBAN: /\b[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}\b/g,
  PHONE: /(?:\+?\d[\d\s().-]{7,}\d|\(\d{2,5}\)[\d\s.-]{5,}\d)/g,
  IP_ADDRESS_V4: /\b\d{1,3}(?:\.\d{1,3}){3}\b/g,
  IP_ADDRESS_V6: new RegExp(IPV6_VALUE_REGEX.source, "g"),
  IP_ADDRESS_MAC: MAC_ADDRESS_REGEX,
  URL: /https?:\/\/[^\s"'<>]+/gi,
  UK_REF: /\b(?:UAN|GWF|CAS|COS)[-:\s]*(?=[A-Z0-9]{5,16}\b)(?=[A-Z0-9]*\d)[A-Z0-9]{5,16}\b/g,
  PASSPORT: /\bpassport(?:\s+(?:no|number|renewal))?\s*[:#-]?\s*((?=[A-Z0-9]{6,12}\b)(?=[A-Z0-9]*\d)[A-Z0-9]{6,12})\b/gi,
  DATE: new RegExp(`\\b(?:\\d{4}-\\d{2}-\\d{2}|\\d{1,2}\\/\\d{1,2}\\/\\d{2,4}|\\d{1,2}-\\d{1,2}-\\d{2,4}|\\d{1,2}(?:st|nd|rd|th)?${INLINE_WS_PATTERN}${MONTH_NAME_PATTERN}${INLINE_WS_PATTERN}\\d{4}|${MONTH_NAME_PATTERN}${INLINE_WS_PATTERN}\\d{1,2}(?:st|nd|rd|th)?(?:,${INLINE_WS_PATTERN}|\\s+)\\d{4})\\b`, 'gi'),
  UK_POSTCODE: /\b[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b/gi,
  ADDRESS_US: /\b\d{1,6}[A-Za-z]?\s+(?:[A-Z][A-Za-z0-9 .'’-]+\s+){0,5}(?:Street|St|Road|Rd|Avenue|Ave|Lane|Ln|Drive|Dr|Court|Ct|Place|Pl|Boulevard|Blvd|Parkway|Pkwy),?\s+[A-Z][A-Za-z .'’-]+,?\s+[A-Z]{2}\s+\d{5}(?:-\d{4})?\b/gi,
  ADDRESS_AU: /\b\d{1,6}[A-Za-z]?\s+(?:[A-Z][A-Za-z0-9 .'’-]+\s+){0,5}(?:Street|St|Road|Rd|Avenue|Ave|Lane|Ln|Drive|Dr|Court|Ct|Place|Pl|Boulevard|Blvd|Parade|Pde),?\s+[A-Z][A-Za-z .'’-]+\s+(?:NSW|VIC|QLD|SA|WA|TAS|NT|ACT)\s+\d{4}\b/gi,
  ADDRESS_CA: /\b\d{1,6}[A-Za-z]?\s+(?:[A-Z][A-Za-z0-9 .'’-]+\s+){0,5}(?:Street|St|Road|Rd|Avenue|Ave|Lane|Ln|Drive|Dr|Court|Ct|Place|Pl|Boulevard|Blvd)(?:\s+(?:East|West|North|South|E|W|N|S))?,?\s+[A-Z][A-Za-z .'’-]+\s+(?:AB|BC|MB|NB|NL|NS|NT|NU|ON|PE|QC|SK|YT)\s+[A-Z]\d[A-Z]\s?\d[A-Z]\d\b/gi,
  ADDRESS_UK_FULL: new RegExp(`\\b\\d{1,5}[A-Za-z]?${INLINE_WS_PATTERN}(?:${NAME_TOKEN_PATTERN}${INLINE_WS_PATTERN}){0,4}(?:Street|St|Road|Rd|Avenue|Ave|Lane|Ln|Drive|Dr|Close|Way|Terrace|Terr|Court|Ct|Place|Pl|Square|Sq|Plaza|Boulevard|Blvd|Parkway|Pkwy|View)\\b(?:,\\s*[A-Z][A-Za-z' -]{1,40}\\s+[A-Z]{1,2}\\d[A-Z\\d]?\\s?\\d[A-Z]{2}\\b|,\\s*[A-Z][A-Za-z' -]{1,40}\\b)?(?:\\s*(?:\\r?\\n|,\\s*)\\s*(?:United${INLINE_WS_PATTERN}Kingdom|UK|England${INLINE_WS_PATTERN}and${INLINE_WS_PATTERN}Wales))?`, 'g'),
  ADDRESS_UK_POSTCODE_TRAIL: new RegExp(`\\b\\d{1,5}[A-Za-z]?${INLINE_WS_PATTERN}(?:${NAME_TOKEN_PATTERN}${INLINE_WS_PATTERN}){0,4}(?:Street|St|Road|Rd|Avenue|Ave|Lane|Ln|Drive|Dr|Close|Way|Terrace|Terr|Court|Ct|Place|Pl|Square|Sq|Plaza|Boulevard|Blvd|Parkway|Pkwy|View)\\b(?:${INLINE_WS_PATTERN}(?:[A-Z][A-Za-z'’-]+|[A-Z])){0,5}${INLINE_WS_PATTERN}[A-Z]{1,2}\\d[A-Z\\d]?\\s?\\d[A-Z]{2}\\b`, 'gi'),
  ADDRESS_EU_NUMBERED: new RegExp(`\\b\\d{1,5}[A-Za-z]?${INLINE_WS_PATTERN}(?:${ADDRESS_STREET_WORDS})(?:${INLINE_WS_PATTERN}(?:${ADDRESS_CONNECTOR_WORDS}|${CITY_TOKEN_PATTERN})){1,6}(?:,\\s*\\d{4,5}${INLINE_WS_PATTERN}${CITY_TOKEN_PATTERN}(?:${INLINE_WS_PATTERN}${CITY_TOKEN_PATTERN}){0,2})?\\b`, 'g'),
  ADDRESS_SHORT_NUMBERED: new RegExp(`\\b\\d{1,5}[A-Za-z]?${INLINE_WS_PATTERN}${CITY_TOKEN_PATTERN}(?:${INLINE_WS_PATTERN}${CITY_TOKEN_PATTERN}){0,2},\\s*(?:${CITY_TOKEN_PATTERN}|[A-Z]{2,})(?:${INLINE_WS_PATTERN}(?:${CITY_TOKEN_PATTERN}|[A-Z]{2,})){0,2}(?:${INLINE_WS_PATTERN}[A-Z]{1,2}\\d[A-Z\\d]?\\s?\\d[A-Z]{2})?\\b`, 'g'),
  ADDRESS_EU_TRAILING_NUMBER: new RegExp(`\\b(?:${ADDRESS_STREET_WORDS})(?:${INLINE_WS_PATTERN}(?:${ADDRESS_CONNECTOR_WORDS}|${CITY_TOKEN_PATTERN})){1,6}${INLINE_WS_PATTERN}\\d{1,5}[A-Za-z]?(?:,\\s*\\d{4,5}${INLINE_WS_PATTERN}${CITY_TOKEN_PATTERN}(?:${INLINE_WS_PATTERN}${CITY_TOKEN_PATTERN}){0,2})?\\b`, 'g'),
  ADDRESS_SG_BLOCK: new RegExp(`\\b(?:${ORG_WORD_PATTERN}|${CITY_TOKEN_PATTERN})(?:${INLINE_WS_PATTERN}(?:${ORG_WORD_PATTERN}|${CITY_TOKEN_PATTERN}|Financial|Centre|Center|Tower|Building|Plaza|Bay)){1,6}(?:\\s*(?:\\r?\\n|,\\s*)\\s*(?:Tower${INLINE_WS_PATTERN}\\d+|#${INLINE_WS_PATTERN}?\\d{1,2}-\\d{2}|Tower${INLINE_WS_PATTERN}\\d+${INLINE_WS_PATTERN}#\\d{1,2}-\\d{2}))?(?:\\s*(?:\\r?\\n|,\\s*)\\s*Singapore${INLINE_WS_PATTERN}\\d{6})\\b`, 'gi'),
  ADDRESS_INTL_BLOCK: new RegExp(`\\b(?:${ORG_WORD_PATTERN}|${CITY_TOKEN_PATTERN})(?:${INLINE_WS_PATTERN}(?:${ORG_WORD_PATTERN}|${CITY_TOKEN_PATTERN}|Financial|Centre|Center|Tower|Building|Plaza|Bay|Suite|Floor|Level|Unit|Block)){1,8}(?:\\s*(?:\\r?\\n|,\\s*)\\s*(?:Tower${INLINE_WS_PATTERN}\\d+|Suite${INLINE_WS_PATTERN}[A-Za-z0-9-]+|Floor${INLINE_WS_PATTERN}\\d+|Level${INLINE_WS_PATTERN}\\d+|Unit${INLINE_WS_PATTERN}[A-Za-z0-9-]+|#${INLINE_WS_PATTERN}?\\d{1,3}-\\d{2}))?(?:\\s*(?:\\r?\\n|,\\s*)\\s*(?:${CITY_TOKEN_PATTERN}(?:${INLINE_WS_PATTERN}${CITY_TOKEN_PATTERN}){0,3}${INLINE_WS_PATTERN}\\d{4,6}|\\d{4,6}${INLINE_WS_PATTERN}${CITY_TOKEN_PATTERN}(?:${INLINE_WS_PATTERN}${CITY_TOKEN_PATTERN}){0,3}|${CITY_TOKEN_PATTERN}(?:${INLINE_WS_PATTERN}${CITY_TOKEN_PATTERN}){0,3}))(?:\\s*(?:\\r?\\n|,\\s*)\\s*(?:Singapore|United${INLINE_WS_PATTERN}Kingdom|UK|England${INLINE_WS_PATTERN}and${INLINE_WS_PATTERN}Wales|France|Spain|Germany|Italy|Netherlands|Portugal|United${INLINE_WS_PATTERN}States|USA|European${INLINE_WS_PATTERN}Union))?\\b`, 'gi'),
  ADDRESS_TOWER_BLOCK: new RegExp(`\\b(?:${CITY_TOKEN_PATTERN}|${ORG_WORD_PATTERN})(?:${INLINE_WS_PATTERN}(?:${CITY_TOKEN_PATTERN}|${ORG_WORD_PATTERN}|Centre|Center|Tower|Suite|Floor|Level|Unit|Block)){0,5}${INLINE_WS_PATTERN}Tower${INLINE_WS_PATTERN}\\d+${INLINE_WS_PATTERN}#\\d{1,3}-\\d{2}(?:,\\s*Singapore${INLINE_WS_PATTERN}\\d{6})?\\b`, 'gi'),
  ADDRESS_POSTCODE_CITY: new RegExp(`\\b(?!19\\d{2}\\b)(?!20\\d{2}\\b)\\d{4,5}${INLINE_WS_PATTERN}${CITY_TOKEN_PATTERN}(?:${INLINE_WS_PATTERN}${CITY_TOKEN_PATTERN}){0,2}\\b`, 'g'),
  ADDRESS_VIA: new RegExp(`\\bVia${INLINE_WS_PATTERN}${NAME_TOKEN_PATTERN}(?:${INLINE_WS_PATTERN}${NAME_TOKEN_PATTERN}){0,2}\\b`, 'g'),
  COORDINATE: /\b\d{1,3}\.\d+\s*°?\s*[NS],\s*\d{1,3}\.\d+\s*°?\s*[EW]\b/gi,
  COORDINATE_DECIMAL: COORDINATE_DECIMAL_REGEX,
  FILE_PATH: /(?<!https:)(?<!http:)\/(?:[^\s/]+\/)+[^\s/]*/g,
  FILE_PATH_WINDOWS: /\b[A-Z]:\\(?:[^\\\s]+\\)*[^\\\s]+\b/g,
  FILE_PATH_UNC: UNC_FILE_PATH_REGEX,
}

const IMMIGRATION = /\b(visa|ukvi|uan|gwf|cas|cos|sponsor|brp|ilr|immigration|home office)\b/i
const SUPPORTED_LANGUAGE_CODE = 'en'
const SUPPORTED_LANGUAGE_LABEL = 'English'
const UNKNOWN_LANGUAGE_CODE = 'unknown'
const NON_ENGLISH_WARNING = 'This text appears to be non-English. Entity detection may be less accurate.'
const LANGUAGE_HINTS = {
  en: new Set(['the', 'and', 'is', 'are', 'was', 'were', 'with', 'from', 'that', 'this', 'have', 'has']),
  es: new Set(['el', 'la', 'de', 'que', 'hola', 'gracias', 'para', 'con', 'una', 'por', 'me', 'llamo', 'en', 'y']),
  fr: new Set(['le', 'la', 'de', 'bonjour', 'merci', 'avec', 'pour', 'une', 'dans', 'est', 'et', 'je', 'vous']),
  de: new Set(['der', 'die', 'das', 'und', 'mit', 'für', 'ist', 'nicht', 'ich', 'sie', 'ein', 'eine', 'den']),
  it: new Set(['il', 'lo', 'la', 'ciao', 'grazie', 'con', 'per', 'che', 'una', 'sono', 'non', 'nel', 'gli']),
  pt: new Set(['olá', 'ola', 'obrigado', 'com', 'para', 'que', 'uma', 'não', 'voce', 'você', 'está', 'em', 'de']),
  nl: new Set(['de', 'het', 'een', 'en', 'met', 'voor', 'niet', 'ik', 'je', 'dat', 'dit', 'van']),
}
const LANGUAGE_ACCENT_HINTS = {
  es: ['ñ', 'á', 'é', 'í', 'ó', 'ú'],
  fr: ['à', 'â', 'ç', 'è', 'é', 'ê', 'ë', 'î', 'ï', 'ô', 'ù', 'û', 'ü', 'œ'],
  de: ['ä', 'ö', 'ü', 'ß'],
  it: ['à', 'è', 'é', 'ì', 'ò', 'ù'],
  pt: ['ã', 'â', 'á', 'à', 'ç', 'é', 'ê', 'í', 'ó', 'ô', 'õ', 'ú'],
}
const TOKEN_META = {
  PERSON: { label: 'Person', emoji: '👤' },
  EMAIL: { label: 'Email', emoji: '📧' },
  CONNECTION_STRING: { label: 'Connection String', emoji: '🔌' },
  API_KEY: { label: 'API Key', emoji: '🔑' },
  CRYPTO_WALLET: { label: 'Crypto Wallet', emoji: '🪙' },
  ANALYTICS_ID: { label: 'Analytics ID', emoji: '📊' },
  BOOKING_REFERENCE: { label: 'Booking Reference', emoji: '🎟' },
  TICKET_REFERENCE: { label: 'Ticket Reference', emoji: '🎫' },
  EMPLOYEE_ID: { label: 'Employee ID', emoji: '🪪' },
  ORDER_ID: { label: 'Order ID', emoji: '🧾' },
  TRANSACTION_ID: { label: 'Transaction ID', emoji: '💸' },
  COMPANY_REGISTRATION_NUMBER: { label: 'Company Registration Number', emoji: '🏷' },
  INVOICE_NUMBER: { label: 'Invoice Number', emoji: '🧾' },
  CREDIT_CARD: { label: 'Payment Card Number', emoji: '💳' },
  GOVERNMENT_ID: { label: 'Government ID', emoji: '🪪' },
  BANK_ACCOUNT: { label: 'Bank Account', emoji: '🏦' },
  PRIVATE_KEY: { label: 'Private Key', emoji: '🔐' },
  PHONE: { label: 'Phone', emoji: '📞' },
  IP_ADDRESS: { label: 'IP Address', emoji: '🌐' },
  ADDRESS: { label: 'Location', emoji: '📍' },
  ORG: { label: 'Organisation', emoji: '🏢' },
  DATE: { label: 'Date', emoji: '📅' },
  URL: { label: 'Web Address', emoji: '🔗' },
  USERNAME: { label: 'Username', emoji: '🏷' },
  COORDINATE: { label: 'Coordinate', emoji: '🧭' },
  FILE_PATH: { label: 'File Path', emoji: '🗂' },
}
const ENTITY_PRIORITY = {
  EMAIL: 0,
  URL: 1,
  CONNECTION_STRING: 1,
  CRYPTO_WALLET: 2,
  API_KEY: 3,
  ANALYTICS_ID: 3,
  PRIVATE_KEY: 4,
  CREDIT_CARD: 5,
  GOVERNMENT_ID: 6,
  BANK_ACCOUNT: 7,
  COMPANY_REGISTRATION_NUMBER: 8,
  INVOICE_NUMBER: 9,
  EMPLOYEE_ID: 10,
  BOOKING_REFERENCE: 11,
  TICKET_REFERENCE: 12,
  ORDER_ID: 13,
  TRANSACTION_ID: 14,
  IP_ADDRESS: 15,
  PHONE: 16,
  ADDRESS: 17,
  DATE: 18,
  PERSON: 19,
  ORG: 20,
  FILE_PATH: 21,
  USERNAME: 22,
  COORDINATE: 23,
}

export function detectLanguage(text) {
  const cleaned = String(text || '').replace(/https?:\/\/\S+|\b\S+@\S+\b|\d+/g, ' ')
  const letters = Array.from(cleaned).filter((char) => /\p{L}/u.test(char))
  if (letters.length === 0) return SUPPORTED_LANGUAGE_CODE

  const scriptCounts = {
    ru: (cleaned.match(/[Ѐ-ӿ]/g) || []).length,
    ar: (cleaned.match(/[\u0600-\u06FF]/g) || []).length,
    zh: (cleaned.match(/[\u4E00-\u9FFF]/g) || []).length,
    ja: (cleaned.match(/[\u3040-\u30FF]/g) || []).length,
  }
  const scriptThreshold = Math.max(2, Math.floor(letters.length * 0.2))
  for (const [code, count] of Object.entries(scriptCounts)) {
    if (count >= scriptThreshold) return code
  }

  const words = cleaned.toLowerCase().match(/[a-zà-öø-ÿ']+/gi) || []
  if (words.length < 4) return UNKNOWN_LANGUAGE_CODE

  const scores = Object.fromEntries(
    Object.entries(LANGUAGE_HINTS).map(([code, hints]) => {
      let score = words.reduce((total, word) => total + (hints.has(word) ? 1 : 0), 0)
      for (const marker of LANGUAGE_ACCENT_HINTS[code] || []) {
        if (cleaned.toLowerCase().includes(marker)) score += 1
      }
      return [code, score]
    })
  )

  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1])
  const [bestCode, bestScore] = ranked[0]
  const runnerUp = ranked[1]?.[1] || 0
  if (bestScore >= 2 && bestScore >= runnerUp + 1) return bestCode
  return UNKNOWN_LANGUAGE_CODE
}

export function getLanguageWarning(text) {
  const detectedLanguage = detectLanguage(text)
  return {
    warning: detectedLanguage !== SUPPORTED_LANGUAGE_CODE && detectedLanguage !== UNKNOWN_LANGUAGE_CODE ? NON_ENGLISH_WARNING : null,
    detected_language: detectedLanguage,
    supported_language: SUPPORTED_LANGUAGE_LABEL,
  }
}

function shouldApplyPronounReversal(text) {
  const language = detectLanguage(text)
  if (language === SUPPORTED_LANGUAGE_CODE) return true
  if (language !== UNKNOWN_LANGUAGE_CODE) return false

  const words = String(text || '').toLowerCase().match(/[a-zà-öø-ÿ']+/gi) || []
  if (words.length === 0) return false

  const englishScore = words.reduce((total, word) => (
    total + (LANGUAGE_HINTS.en.has(word) || PRONOUN_ENGLISH_HINTS.has(word) ? 1 : 0)
  ), 0)

  let foreignScore = 0
  for (const [code, hints] of Object.entries(LANGUAGE_HINTS)) {
    if (code === SUPPORTED_LANGUAGE_CODE) continue
    foreignScore = Math.max(foreignScore, words.reduce((total, word) => total + (hints.has(word) ? 1 : 0), 0))
  }
  return englishScore > 0 && englishScore >= foreignScore + 1
}

// Rule IDs are append-only diagnostic identities; never use detector scores as calibrated confidence.
const REGEX_RULE_IDS = new Map(Object.entries(REGEX).map(([key, value]) => [value, `regex.${key}`]))

function detectRegex(text, enabled) {
  const out = []
  const add = (type, regex, score = 0.99) => {
    if (!enabled.has(type) && !(type === 'CONNECTION_STRING' && enabled.has('URL'))) return
    regex.lastIndex = 0
    let m
    while ((m = regex.exec(text)) !== null) {
      let start = m.index
      let end = m.index + m[0].length
      if (regex === REGEX.COMPANY_REGISTRATION_NUMBER || regex === REGEX.VAT_NUMBER) {
        start = m.index + m[0].lastIndexOf(m[1])
        end = start + m[1].length
      }
      if (regex === REGEX.API_KEY_BEARER || regex === REGEX.API_KEY_BASIC || regex === REGEX.PASSWORD_LABELED || regex === REGEX.PASSWORD_PHRASE || regex === REGEX.PASSWORD_TRAILING || regex === REGEX.API_KEY_STANDALONE) {
        if (m[1]) {
          start = m.index + m[0].lastIndexOf(m[1])
          end = start + m[1].length
        }
      }
      if (regex === REGEX.GOVERNMENT_ID_NHS || regex === REGEX.GOVERNMENT_ID_PAYE || regex === REGEX.GOVERNMENT_ID_TAX_CODE || regex === REGEX.GOVERNMENT_ID_LABELED || regex === REGEX.BANK_ACCOUNT_SORT_CODE || regex === REGEX.BANK_ACCOUNT_LABELED) {
        if (m[1]) {
          start = m.index + m[0].lastIndexOf(m[1])
          end = start + m[1].length
        }
      }
      // Include leading '+' for phone values like +44 7700 900123.
      if (type === 'PHONE' && start > 0 && text[start - 1] === '+') {
        start -= 1
      }
      if (looksLikeExistingPlaceholder(text.slice(start, end))) continue
      if (insideExistingToken(text, start, end)) continue
      if (isProtectedHeadingLine(text, start)) continue
      if (type === 'URL' && !extractUrlCandidate(text.slice(start, end))) {
        continue
      }
      if (type === 'URL' && isApiKeyValue(text.slice(start, end))) {
        continue
      }
      if (regex === REGEX.API_KEY_STANDALONE && !isLikelyStandaloneSecret(text, start, end, text.slice(start, end))) {
        continue
      }
      if (regex === REGEX.PASSWORD_PHRASE && !isLikelyPasswordPhraseSecret(text.slice(start, end))) {
        continue
      }
      if (regex === REGEX.PASSWORD_TRAILING && !isLikelyPasswordPhraseSecret(text.slice(start, end))) {
        continue
      }
      if (type === 'PHONE' && !isLikelyPhoneValue(text.slice(start, end))) {
        continue
      }
      if (type === 'PHONE' && hasBookingOrOrderContext(text, start)) {
        continue
      }
      if (type === 'API_KEY' && insideFilePath(text, start, end)) {
        continue
      }
      if (type === 'EMAIL' && insideConnectionString(text, start, end)) {
        continue
      }
      if (type === 'ADDRESS' && isAddressFalsePositive(text, start, text.slice(start, end))) {
        continue
      }
      if (type === 'ADDRESS' && isProtectedRegionPhrase(text.slice(start, end))) {
        continue
      }
      out.push({ provenance: 'regex', ruleId: REGEX_RULE_IDS.get(regex) || `regex.${type}`, type, start, end, score })
    }
  }

  add('EMAIL', REGEX.EMAIL)
  add('CONNECTION_STRING', REGEX.CONNECTION_STRING)
  add('URL', REGEX.URL)
  add('URL', REGEX.URL_HOSTNAME)
  add('API_KEY', REGEX.API_KEY_OPENAI)
  add('API_KEY', REGEX.API_KEY_AWS)
  add('API_KEY', REGEX.API_KEY_GITHUB)
  add('API_KEY', REGEX.API_KEY_GITLAB)
  add('API_KEY', REGEX.API_KEY_GOOGLE)
  add('API_KEY', REGEX.API_KEY_SSH_PUBLIC)
  add('API_KEY', REGEX.API_KEY_JWT)
  add('API_KEY', REGEX.API_KEY_BEARER)
  add('API_KEY', REGEX.API_KEY_BASIC)
  add('API_KEY', REGEX.PASSWORD_LABELED)
  add('API_KEY', REGEX.PASSWORD_PHRASE)
  add('API_KEY', REGEX.PASSWORD_TRAILING)
  add('CRYPTO_WALLET', REGEX.CRYPTO_WALLET)
  add('API_KEY', REGEX.API_KEY_STANDALONE)
  add('ANALYTICS_ID', REGEX.ANALYTICS_ID)
  if (enabled.has('API_KEY')) {
    REGEX.API_KEY_LABELED.lastIndex = 0
    let labeled
    while ((labeled = REGEX.API_KEY_LABELED.exec(text)) !== null) {
      const value = labeled[1]
      const start = labeled.index + labeled[0].lastIndexOf(value)
      if (isProtectedHeadingLine(text, start)) continue
      if (insideFilePath(text, start, start + value.length)) continue
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-2', type: 'API_KEY', start, end: start + value.length, score: 0.995 })
    }
    REGEX.PASSWORD_LABELED.lastIndex = 0
    while ((labeled = REGEX.PASSWORD_LABELED.exec(text)) !== null) {
      const value = labeled[1]
      const start = labeled.index + labeled[0].lastIndexOf(value)
      if (isProtectedHeadingLine(text, start)) continue
      if (insideFilePath(text, start, start + value.length)) continue
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-3', type: 'API_KEY', start, end: start + value.length, score: 0.995 })
    }
    REGEX.PASSWORD_PHRASE.lastIndex = 0
    while ((labeled = REGEX.PASSWORD_PHRASE.exec(text)) !== null) {
      const value = labeled[1]
      const start = labeled.index + labeled[0].lastIndexOf(value)
      if (isProtectedHeadingLine(text, start)) continue
      if (!isLikelyPasswordPhraseSecret(value)) continue
      if (insideFilePath(text, start, start + value.length)) continue
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-4', type: 'API_KEY', start, end: start + value.length, score: 0.995 })
    }
    REGEX.PASSWORD_TRAILING.lastIndex = 0
    while ((labeled = REGEX.PASSWORD_TRAILING.exec(text)) !== null) {
      const value = labeled[1]
      const start = labeled.index + labeled[0].lastIndexOf(value)
      if (isProtectedHeadingLine(text, start)) continue
      if (insideFilePath(text, start, start + value.length)) continue
      if (!isLikelyPasswordPhraseSecret(value)) continue
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-5', type: 'API_KEY', start, end: start + value.length, score: 0.995 })
    }
  }
  add('INVOICE_NUMBER', REGEX.INVOICE_NUMBER)
  if (enabled.has('EMPLOYEE_ID')) {
    REGEX.EMPLOYEE_ID.lastIndex = 0
    let employeeId
    while ((employeeId = REGEX.EMPLOYEE_ID.exec(text)) !== null) {
      const value = employeeId[1]
      const start = employeeId.index + employeeId[0].lastIndexOf(value)
      if (isProtectedHeadingLine(text, start)) continue
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-6', type: 'EMPLOYEE_ID', start, end: start + value.length, score: 0.995 })
    }
  }
  if (enabled.has('BOOKING_REFERENCE')) {
    REGEX.BOOKING_REFERENCE.lastIndex = 0
    let booking
    while ((booking = REGEX.BOOKING_REFERENCE.exec(text)) !== null) {
      const value = booking[1]
      const start = booking.index + booking[0].lastIndexOf(value)
      if (isProtectedHeadingLine(text, start)) continue
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-7', type: 'BOOKING_REFERENCE', start, end: start + value.length, score: 0.995 })
    }
  }
  if (enabled.has('TICKET_REFERENCE')) {
    REGEX.TICKET_REFERENCE.lastIndex = 0
    let ticket
    while ((ticket = REGEX.TICKET_REFERENCE.exec(text)) !== null) {
      const value = ticket[1]
      const start = ticket.index + ticket[0].lastIndexOf(value)
      if (isProtectedHeadingLine(text, start)) continue
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-8', type: 'TICKET_REFERENCE', start, end: start + value.length, score: 0.995 })
    }
  }
  if (enabled.has('ORDER_ID')) {
    REGEX.ORDER_ID.lastIndex = 0
    let order
    while ((order = REGEX.ORDER_ID.exec(text)) !== null) {
      const value = order[1]
      const start = order.index + order[0].lastIndexOf(value)
      if (isProtectedHeadingLine(text, start)) continue
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-9', type: 'ORDER_ID', start, end: start + value.length, score: 0.995 })
    }
  }
  if (enabled.has('TRANSACTION_ID')) {
    REGEX.TRANSACTION_ID.lastIndex = 0
    let txn
    while ((txn = REGEX.TRANSACTION_ID.exec(text)) !== null) {
      const value = txn[1]
      const start = txn.index + txn[0].lastIndexOf(value)
      if (isProtectedHeadingLine(text, start)) continue
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-10', type: 'TRANSACTION_ID', start, end: start + value.length, score: 0.995 })
    }
    REGEX.TRANSACTION_ID_DIRECT.lastIndex = 0
    while ((txn = REGEX.TRANSACTION_ID_DIRECT.exec(text)) !== null) {
      if (isProtectedHeadingLine(text, txn.index)) continue
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-11', type: 'TRANSACTION_ID', start: txn.index, end: txn.index + txn[0].length, score: 0.995 })
    }
  }
  add('COMPANY_REGISTRATION_NUMBER', REGEX.VAT_NUMBER)
  if (enabled.has('COMPANY_REGISTRATION_NUMBER')) {
    REGEX.COMPANY_REGISTRATION_NUMBER.lastIndex = 0
    let reg
    while ((reg = REGEX.COMPANY_REGISTRATION_NUMBER.exec(text)) !== null) {
      const value = reg[1]
      const start = reg.index + reg[0].lastIndexOf(value)
      if (isProtectedHeadingLine(text, start)) continue
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-12', type: 'COMPANY_REGISTRATION_NUMBER', start, end: start + value.length, score: 0.995 })
    }
  }
  add('PRIVATE_KEY', REGEX.PRIVATE_KEY_BLOCK)
  add('PRIVATE_KEY', REGEX.PRIVATE_KEY_HEADER)
  add('GOVERNMENT_ID', REGEX.GOVERNMENT_ID_SSN)
  add('GOVERNMENT_ID', REGEX.GOVERNMENT_ID_UK_NI)
  add('GOVERNMENT_ID', REGEX.GOVERNMENT_ID_NHS)
  add('GOVERNMENT_ID', REGEX.GOVERNMENT_ID_PAYE)
  add('GOVERNMENT_ID', REGEX.GOVERNMENT_ID_TAX_CODE)
  add('GOVERNMENT_ID', REGEX.GOVERNMENT_ID_LABELED)
  if (enabled.has('GOVERNMENT_ID')) {
    REGEX.UK_REF.lastIndex = 0
    let governmentId
    while ((governmentId = REGEX.UK_REF.exec(text)) !== null) {
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-13', type: 'GOVERNMENT_ID', start: governmentId.index, end: governmentId.index + governmentId[0].length, score: 0.995 })
    }
    REGEX.PASSPORT.lastIndex = 0
    while ((governmentId = REGEX.PASSPORT.exec(text)) !== null) {
      const value = governmentId[1]
      const start = governmentId.index + governmentId[0].lastIndexOf(value)
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-14', type: 'GOVERNMENT_ID', start, end: start + value.length, score: 0.995 })
    }
  }
  add('BANK_ACCOUNT', REGEX.BANK_ACCOUNT_IBAN)
  add('BANK_ACCOUNT', REGEX.BANK_ACCOUNT_SORT_CODE)
  add('BANK_ACCOUNT', REGEX.BANK_ACCOUNT_LABELED)
  const addValidated = (type, regex, validator, score = 0.99) => {
    if (!enabled.has(type)) return
    regex.lastIndex = 0
    let m
    while ((m = regex.exec(text)) !== null) {
      if (!validator(m[0])) continue
      if (isProtectedHeadingLine(text, m.index)) continue
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-15', type, start: m.index, end: m.index + m[0].length, score })
    }
  }
  addValidated('CREDIT_CARD', REGEX.CREDIT_CARD, passesLuhn)
  add('IP_ADDRESS', REGEX.IP_ADDRESS_V4)
  add('IP_ADDRESS', REGEX.IP_ADDRESS_V6)
  add('IP_ADDRESS', REGEX.IP_ADDRESS_MAC)
  add('PHONE', REGEX.PHONE)

  if (enabled.has('ADDRESS')) {
    // Prefer full address spans first to avoid partial leaks.
    for (const key of ['ADDRESS_US', 'ADDRESS_AU', 'ADDRESS_CA']) {
      REGEX[key].lastIndex = 0
      let internationalAddress
      while ((internationalAddress = REGEX[key].exec(text)) !== null) {
        if (isProtectedHeadingLine(text, internationalAddress.index)) continue
        if (isAddressFalsePositive(text, internationalAddress.index, internationalAddress[0])) continue
        out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-16', type: 'ADDRESS', start: internationalAddress.index, end: internationalAddress.index + internationalAddress[0].length, score: 0.997 })
      }
    }
    REGEX.ADDRESS_UK_FULL.lastIndex = 0
    let m
    while ((m = REGEX.ADDRESS_UK_FULL.exec(text)) !== null) {
      if (isProtectedHeadingLine(text, m.index)) continue
      if (isAddressFalsePositive(text, m.index, m[0])) continue
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-17', type: 'ADDRESS', start: m.index, end: m.index + m[0].length, score: 0.995 })
    }

    REGEX.ADDRESS_UK_POSTCODE_TRAIL.lastIndex = 0
    while ((m = REGEX.ADDRESS_UK_POSTCODE_TRAIL.exec(text)) !== null) {
      if (isProtectedHeadingLine(text, m.index)) continue
      if (isAddressFalsePositive(text, m.index, m[0])) continue
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-18', type: 'ADDRESS', start: m.index, end: m.index + m[0].length, score: 0.994 })
    }

    for (const key of ['ADDRESS_EU_NUMBERED', 'ADDRESS_EU_TRAILING_NUMBER', 'ADDRESS_SHORT_NUMBERED']) {
      REGEX[key].lastIndex = 0
      while ((m = REGEX[key].exec(text)) !== null) {
        if (isProtectedHeadingLine(text, m.index)) continue
        if (isAddressFalsePositive(text, m.index, m[0])) continue
        out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-19', type: 'ADDRESS', start: m.index, end: m.index + m[0].length, score: 0.985 })
      }
    }

    REGEX.ADDRESS_SG_BLOCK.lastIndex = 0
    while ((m = REGEX.ADDRESS_SG_BLOCK.exec(text)) !== null) {
      if (isProtectedHeadingLine(text, m.index)) continue
      if (isAddressFalsePositive(text, m.index, m[0])) continue
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-20', type: 'ADDRESS', start: m.index, end: m.index + m[0].length, score: 0.982 })
    }

    REGEX.ADDRESS_TOWER_BLOCK.lastIndex = 0
    while ((m = REGEX.ADDRESS_TOWER_BLOCK.exec(text)) !== null) {
      if (isProtectedHeadingLine(text, m.index)) continue
      if (isAddressFalsePositive(text, m.index, m[0])) continue
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-21', type: 'ADDRESS', start: m.index, end: m.index + m[0].length, score: 0.984 })
    }

    REGEX.ADDRESS_VIA.lastIndex = 0
    while ((m = REGEX.ADDRESS_VIA.exec(text)) !== null) {
      if (isProtectedHeadingLine(text, m.index)) continue
      if (isAddressFalsePositive(text, m.index, m[0])) continue
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-22', type: 'ADDRESS', start: m.index, end: m.index + m[0].length, score: 0.97 })
    }

    // Capture city + postcode chunks even when street portion is missing/ambiguous.
    const cityPostcode = /\b[A-Z][A-Za-z' -]{1,40}\s+[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b/g
    while ((m = cityPostcode.exec(text)) !== null) {
      if (isProtectedHeadingLine(text, m.index)) continue
      if (isAddressFalsePositive(text, m.index, m[0])) continue
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-23', type: 'ADDRESS', start: m.index, end: m.index + m[0].length, score: 0.96 })
    }

    REGEX.ADDRESS_POSTCODE_CITY.lastIndex = 0
    while ((m = REGEX.ADDRESS_POSTCODE_CITY.exec(text)) !== null) {
      if (isProtectedHeadingLine(text, m.index)) continue
      if (isAddressFalsePositive(text, m.index, m[0])) continue
      out.push({ provenance: 'regex', ruleId: 'detectRegex.candidate-24', type: 'ADDRESS', start: m.index, end: m.index + m[0].length, score: 0.955 })
    }

  }

  add('DATE', REGEX.DATE)
  add('COORDINATE', REGEX.COORDINATE)
  add('COORDINATE', REGEX.COORDINATE_DECIMAL)
  add('FILE_PATH', REGEX.FILE_PATH)
  add('FILE_PATH', REGEX.FILE_PATH_WINDOWS)
  add('FILE_PATH', REGEX.FILE_PATH_UNC)

  return out
}

function detectStructuredFields(text, enabled) {
  const out = []
  const lines = text.split('\n')
  let offset = 0

  const labelMap = {
    person: 'PERSON',
    patient: 'PERSON',
    applicant: 'PERSON',
    student: 'PERSON',
    assistant: 'PERSON',
    contact: 'PERSON',
    signatory: 'PERSON',
    customersignatory: 'PERSON',
    vendorsignatory: 'PERSON',
    partner: 'PERSON',
    associate: 'PERSON',
    tenantrepresentative: 'PERSON',
    parentcontact: 'PERSON',
    primarycontact: 'EMAIL',
    contactnumber: 'PHONE',
    contactno: 'PHONE',
    employee: 'PERSON',
    applicantname: 'PERSON',
    name: 'PERSON',
    preparedby: 'PERSON',
    reporter: 'PERSON',
    escalationowner: 'PERSON',
    claimant: 'PERSON',
    assignedadjuster: 'PERSON',
    manager: 'PERSON',
    director: 'PERSON',
    supervisor: 'PERSON',
    owner: 'PERSON',
    candidate: 'PERSON',
    legalcontact: 'PERSON',
    consultant: 'PERSON',
    engineer: 'PERSON',
    founder: 'PERSON',
    passenger: 'PERSON',
    witness: 'PERSON',
    attorney: 'PERSON',
    beneficiary: 'PERSON',
    nextofkin: 'PERSON',
    accountholder: 'PERSON',
    guardian: 'PERSON',
    guest: 'PERSON',
    customer: 'PERSON',
    agent: 'PERSON',
    policyholder: 'PERSON',
    recipient: 'PERSON',
    executor: 'PERSON',
    email: 'EMAIL',
    universityemail: 'EMAIL',
    phone: 'PHONE',
    address: 'ADDRESS',
    correspondenceaddress: 'ADDRESS',
    referenceaddress: 'ADDRESS',
    organisation: 'ORG',
    organization: 'ORG',
    matter: 'ORG',
    sponsororganisation: 'ORG',
    sponsororganization: 'ORG',
    employer: 'ORG',
    currentemployer: 'ORG',
    placementcompany: 'ORG',
    gppractice: 'ORG',
    vendor: 'ORG',
    supplier: 'ORG',
    insurer: 'ORG',
    landlord: 'ORG',
    school: 'ORG',
    hospital: 'ORG',
    clientorganisation: 'ORG',
    clientorganization: 'ORG',
    date: 'DATE',
    url: 'URL',
    website: 'URL',
    webaddress: 'URL',
    apikey: 'API_KEY',
    password: 'API_KEY',
    passwd: 'API_KEY',
    passphrase: 'API_KEY',
    pwd: 'API_KEY',
    wallet: 'CRYPTO_WALLET',
    walletaddress: 'CRYPTO_WALLET',
    cryptowallet: 'CRYPTO_WALLET',
    cryptoaddress: 'CRYPTO_WALLET',
    ethaddress: 'CRYPTO_WALLET',
    ethwallet: 'CRYPTO_WALLET',
    btcaddress: 'CRYPTO_WALLET',
    btcwallet: 'CRYPTO_WALLET',
    bitcoinaddress: 'CRYPTO_WALLET',
    bitcoinwallet: 'CRYPTO_WALLET',
    analyticsid: 'ANALYTICS_ID',
    'analytics id': 'ANALYTICS_ID',
    deviceid: 'ANALYTICS_ID',
    measurementid: 'ANALYTICS_ID',
    'measurement id': 'ANALYTICS_ID',
    creditcard: 'CREDIT_CARD',
    governmentid: 'GOVERNMENT_ID',
    nhsno: 'GOVERNMENT_ID',
    nhsnumber: 'GOVERNMENT_ID',
    nhs: 'GOVERNMENT_ID',
    payereference: 'GOVERNMENT_ID',
    employerpayereference: 'GOVERNMENT_ID',
    taxcode: 'GOVERNMENT_ID',
    passport: 'GOVERNMENT_ID',
    passportno: 'GOVERNMENT_ID',
    passportnumber: 'GOVERNMENT_ID',
    medicalrecord: 'GOVERNMENT_ID',
    medicalrecordno: 'GOVERNMENT_ID',
    medicalrecordnumber: 'GOVERNMENT_ID',
    mrn: 'GOVERNMENT_ID',
    frequentflyer: 'GOVERNMENT_ID',
    frequentflyerno: 'GOVERNMENT_ID',
    frequentflyernumber: 'GOVERNMENT_ID',
    bankaccount: 'BANK_ACCOUNT',
    sortcode: 'BANK_ACCOUNT',
    accountnumber: 'BANK_ACCOUNT',
    accountno: 'BANK_ACCOUNT',
    bookingreference: 'BOOKING_REFERENCE',
    bookingref: 'BOOKING_REFERENCE',
    ticketnumber: 'TICKET_REFERENCE',
    ticketreference: 'TICKET_REFERENCE',
    eticketno: 'TICKET_REFERENCE',
    eticketnumber: 'TICKET_REFERENCE',
    reservation: 'BOOKING_REFERENCE',
    pnr: 'BOOKING_REFERENCE',
    orderid: 'ORDER_ID',
    caseid: 'ORDER_ID',
    policyno: 'ORDER_ID',
    policynumber: 'ORDER_ID',
    policyid: 'ORDER_ID',
    matterid: 'ORDER_ID',
    claimno: 'ORDER_ID',
    claimnumber: 'ORDER_ID',
    claimid: 'ORDER_ID',
    leasereference: 'ORDER_ID',
    courtfilingid: 'ORDER_ID',
    filingid: 'ORDER_ID',
    bookingid: 'BOOKING_REFERENCE',
    employeeid: 'EMPLOYEE_ID',
    employeenumber: 'EMPLOYEE_ID',
    staffid: 'EMPLOYEE_ID',
    staffnumber: 'EMPLOYEE_ID',
    personnelid: 'EMPLOYEE_ID',
    personnelnumber: 'EMPLOYEE_ID',
    studentid: 'EMPLOYEE_ID',
    studentnumber: 'EMPLOYEE_ID',
    companyno: 'COMPANY_REGISTRATION_NUMBER',
    companynumber: 'COMPANY_REGISTRATION_NUMBER',
    gst: 'COMPANY_REGISTRATION_NUMBER',
    gstregno: 'COMPANY_REGISTRATION_NUMBER',
    registration: 'COMPANY_REGISTRATION_NUMBER',
    registrationno: 'COMPANY_REGISTRATION_NUMBER',
    regno: 'COMPANY_REGISTRATION_NUMBER',
    vatno: 'COMPANY_REGISTRATION_NUMBER',
    vatnumber: 'COMPANY_REGISTRATION_NUMBER',
    invoice: 'INVOICE_NUMBER',
    invoicenumber: 'INVOICE_NUMBER',
    invoiceno: 'INVOICE_NUMBER',
    receiptid: 'ORDER_ID',
    transactionid: 'TRANSACTION_ID',
    paymentid: 'TRANSACTION_ID',
    chargeid: 'TRANSACTION_ID',
    privatekey: 'PRIVATE_KEY',
    slack: 'USERNAME',
    slackuser: 'USERNAME',
    slackusername: 'USERNAME',
    username: 'USERNAME',
    userid: 'USERNAME',
    user: 'USERNAME',
    github: 'USERNAME',
    githubuser: 'USERNAME',
    githubusername: 'USERNAME',
    gitlab: 'USERNAME',
    gitlabuser: 'USERNAME',
    gitlabusername: 'USERNAME',
    discord: 'USERNAME',
    discorduser: 'USERNAME',
    discordusername: 'USERNAME',
    ip: 'IP_ADDRESS',
    serverip: 'IP_ADDRESS',
    ipv4: 'IP_ADDRESS',
    ipv6: 'IP_ADDRESS',
    backupipv6: 'IP_ADDRESS',
    coordinate: 'COORDINATE',
    coordinates: 'COORDINATE',
    filepath: 'FILE_PATH',
    path: 'FILE_PATH',
  }

  for (const line of lines) {
    if (NUMBERED_HEADING_REGEX.test(line.trim())) {
      offset += line.length + 1
      continue
    }
    const m = line.match(/^\s*([A-Za-z][A-Za-z ]{0,32})\s*(?::|->|→)\s*(.+?)\s*$/)
    if (m) {
      const label = m[1].toLowerCase().replace(/\s+/g, '')
      const mapped = labelMap[label]
      if (mapped && enabled.has(mapped)) {
        const value = m[2]
        const valueStartInLine = line.indexOf(value)
        if (valueStartInLine >= 0) {
          if (looksLikeExistingPlaceholder(value)) {
            offset += line.length + 1
            continue
          }
          if (mapped === 'PERSON') {
            const allCapsValue = stripPersonTitle(value).trim()
            if (STRUCTURED_PERSON_LABELS.has(label) && isAllCapsPersonName(allCapsValue)) {
              out.push({ provenance: 'structured', ruleId: 'detectStructuredFields.candidate-1', type: mapped, start: offset + valueStartInLine, end: offset + valueStartInLine + value.length, score: 0.995 })
            }
            const personInList = new RegExp(`(?:Mr|Mrs|Ms|Dr|Prof)\\.?${INLINE_WS_PATTERN}(?:${PERSON_REFERENCE_PATTERN})(?=\\s|$|[),.;:])|(?:${PERSON_REFERENCE_PATTERN})(?=\\s|$|[),.;:])`, 'g')
            let pm
            while ((pm = personInList.exec(value)) !== null) {
              const token = pm[0]
              const start = offset + valueStartInLine + pm.index
              const end = start + token.length
              if (STRUCTURED_PERSON_LABELS.has(label)) {
                const cleaned = stripPersonTitle(token).trim()
                if (!(personSignature(cleaned) || NAME_TOKEN_REGEX.test(cleaned) || isAllCapsPersonName(cleaned))) continue
              } else if (!isPersonSpanValid(text, start, end, token)) {
                continue
              }
              out.push({ provenance: 'structured', ruleId: 'detectStructuredFields.candidate-2', type: mapped, start, end, score: 0.995 })
            }
          } else {
            const extractedValue = extractLabeledValue(value, mapped)
            if (!extractedValue) {
              offset += line.length + 1
              continue
            }
            const extractedOffset = line.indexOf(extractedValue, valueStartInLine)
            if (extractedOffset < 0) {
              offset += line.length + 1
              continue
            }
            out.push({ provenance: 'structured', ruleId: 'detectStructuredFields.candidate-3',
              type: mapped,
              start: offset + extractedOffset,
              end: offset + extractedOffset + extractedValue.length,
              score: 0.995,
            })
          }
        }
      }
    }
    offset += line.length + 1
  }
  return out
}

function extractLabeledValue(segment, type) {
  if (!segment) return ''
  const trimBoundaryPunctuation = (value) => String(value || '').replace(/[),.;:]+$/g, '').trim()
  if (type === 'EMAIL') {
    const m = segment.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/)
    return m ? m[0] : ''
  }
  if (type === 'URL') {
    return extractUrlCandidate(segment)
  }
  if (type === 'CONNECTION_STRING') {
    const m = segment.match(CONNECTION_STRING_REGEX)
    CONNECTION_STRING_REGEX.lastIndex = 0
    return m ? m[0] : ''
  }
  if (type === 'API_KEY') {
    return extractApiKeyCandidate(segment)
  }
  if (type === 'CRYPTO_WALLET') {
    const m = segment.match(CRYPTO_WALLET_REGEX)
    CRYPTO_WALLET_REGEX.lastIndex = 0
    return m ? m[0] : ''
  }
  if (type === 'ANALYTICS_ID') {
    const m = segment.match(ANALYTICS_ID_REGEX)
    ANALYTICS_ID_REGEX.lastIndex = 0
    return m ? m[0] : ''
  }
  if (type === 'PRIVATE_KEY') {
    const m = segment.match(PRIVATE_KEY_BLOCK_REGEX) || segment.match(PRIVATE_KEY_HEADER_REGEX)
    return m ? m[0] : ''
  }
  if (type === 'CREDIT_CARD') {
    const m = segment.match(CREDIT_CARD_REGEX)
    return m && passesLuhn(m[0]) ? m[0] : ''
  }
  if (type === 'GOVERNMENT_ID') {
    const patterns = [
      GOVERNMENT_ID_SSN_REGEX,
      GOVERNMENT_ID_UK_NI_REGEX,
      GOVERNMENT_ID_NHS_REGEX,
      GOVERNMENT_ID_PAYE_REGEX,
      GOVERNMENT_ID_TAX_CODE_REGEX,
      LABELED_GOVERNMENT_ID_REGEX,
    ]
    for (const pattern of patterns) {
      pattern.lastIndex = 0
      const m = pattern.exec(segment)
      if (m) return m[1] || m[0]
    }
    REGEX.PASSPORT.lastIndex = 0
    const passport = REGEX.PASSPORT.exec(segment)
    if (passport) return passport[1]
    REGEX.UK_REF.lastIndex = 0
    const ukRef = REGEX.UK_REF.exec(segment)
    return ukRef ? ukRef[0] : ''
  }
  if (type === 'BANK_ACCOUNT') {
    for (const pattern of [BANK_ACCOUNT_IBAN_REGEX, UK_SORT_CODE_REGEX, LABELED_BANK_ACCOUNT_REGEX]) {
      pattern.lastIndex = 0
      const m = pattern.exec(segment)
      if (m) return m[1] || m[0]
    }
    return ''
  }
  if (type === 'BOOKING_REFERENCE') {
    BOOKING_REFERENCE_REGEX.lastIndex = 0
    const m = BOOKING_REFERENCE_REGEX.exec(segment)
    return m ? m[1] : ''
  }
  if (type === 'TICKET_REFERENCE') {
    TICKET_REFERENCE_REGEX.lastIndex = 0
    const m = TICKET_REFERENCE_REGEX.exec(segment)
    return m ? m[1] : ''
  }
  if (type === 'ORDER_ID') {
    ORDER_ID_REGEX.lastIndex = 0
    const m = ORDER_ID_REGEX.exec(segment)
    return m ? m[1] : ''
  }
  if (type === 'EMPLOYEE_ID') {
    EMPLOYEE_ID_REGEX.lastIndex = 0
    const m = EMPLOYEE_ID_REGEX.exec(segment)
    if (m) return m[1]
    const candidate = trimBoundaryPunctuation(segment)
    return EMPLOYEE_ID_VALUE_REGEX.test(candidate) ? candidate : ''
  }
  if (type === 'TRANSACTION_ID') {
    TRANSACTION_ID_REGEX.lastIndex = 0
    const m = TRANSACTION_ID_REGEX.exec(segment)
    if (m) return m[1]
    TRANSACTION_ID_DIRECT_REGEX.lastIndex = 0
    const direct = TRANSACTION_ID_DIRECT_REGEX.exec(segment)
    return direct ? direct[0] : ''
  }
  if (type === 'COMPANY_REGISTRATION_NUMBER') {
    for (const pattern of [COMPANY_REGISTRATION_NUMBER_REGEX, VAT_NUMBER_REGEX]) {
      pattern.lastIndex = 0
      const m = pattern.exec(segment)
      if (m) return m[1]
    }
    return ''
  }
  if (type === 'PHONE') {
    const m = segment.match(PHONE_VALUE_REGEX)
    return m ? m[0].trim() : ''
  }
  if (type === 'IP_ADDRESS') {
    const m = segment.match(IPV4_VALUE_REGEX) || segment.match(IPV6_VALUE_REGEX) || segment.match(MAC_ADDRESS_REGEX)
    return m ? m[0] : ''
  }
  if (type === 'DATE') {
    const m = segment.match(REGEX.DATE)
    return m ? m[0] : ''
  }
  if (type === 'USERNAME') {
    const atHandle = segment.match(/@\w[\w.-]+/)
    if (atHandle) return atHandle[0]
    const labeled = LABELED_USERNAME_REGEX.exec(segment)
    LABELED_USERNAME_REGEX.lastIndex = 0
    const labeledHandle = labeled ? (labeled[1] || labeled[2] || '') : ''
    if (labeledHandle && !USERNAME_CONTEXT_BLOCK_WORDS.has(String(labeledHandle).toLowerCase().replace(/^@/, ''))) {
      return labeledHandle
    }
    const plain = segment.trim().match(/^@?[a-z0-9][a-z0-9_.-]{2,}$/i)
    if (plain && !isApiKeyValue(plain[0]) && !USERNAME_CONTEXT_BLOCK_WORDS.has(String(plain[0]).toLowerCase().replace(/^@/, ''))) {
      return plain[0]
    }
    return ''
  }
  if (type === 'COORDINATE') {
    const m = segment.match(COORDINATE_REGEX) || segment.match(COORDINATE_DECIMAL_REGEX)
    return m ? m[0] : ''
  }
  if (type === 'INVOICE_NUMBER') {
    const m = segment.match(INVOICE_NUMBER_REGEX)
    return m ? m[0] : ''
  }
  if (type === 'FILE_PATH') {
    const m = segment.match(FILE_PATH_REGEX) || segment.match(WINDOWS_FILE_PATH_REGEX) || segment.match(UNC_FILE_PATH_REGEX)
    return m ? m[0] : ''
  }
  if (type === 'PERSON') {
    PERSON_FULL_NAME_REGEX.lastIndex = 0
    const m = PERSON_FULL_NAME_REGEX.exec(segment)
    return m ? m[0] : ''
  }
  if (type === 'ORG') {
    const stop = segment.search(/,\s*(?:Date|Person|Email|Phone|Address|Organisation|Organization)\b/)
    return trimBoundaryPunctuation(stop >= 0 ? segment.slice(0, stop) : segment)
  }
  if (type === 'ADDRESS') {
    const stop = segment.search(/,\s*(?:Organisation|Organization|Date|Person|Email|Phone|Address)\b/)
    return trimBoundaryPunctuation(stop >= 0 ? segment.slice(0, stop) : segment)
  }
  return segment
}

function detectHeuristics(text, enabled, locked = []) {
  const out = []
  const providerFollowedByMaskedCard = (end) => new RegExp(`^${INLINE_WS_PATTERN}\\*{4}(?:${INLINE_WS_PATTERN}\\*{4}){2}${INLINE_WS_PATTERN}\\d{4}\\b`).test(text.slice(end))
  if (enabled.has('PERSON')) {
    // Narrative single-name cues: "named Liam", "called Sarah".
    const namedOrCalled = new RegExp(`\\b(named|called)\\s+(${PERSON_REFERENCE_PATTERN})\\b`, 'gi')
    let m
    const passengerName = /\bPASSENGER\s+([A-ZÀ-ÖØ-Þ][A-ZÀ-ÖØ-Þ'’\-]{1,}(?:\s+[A-ZÀ-ÖØ-Þ][A-ZÀ-ÖØ-Þ'’\-]{1,}){1,3})(?=\s+(?:FLIGHT|CLASS|FARE|SEAT|FROM|TO|DEPARTURE|BOOKING|E-?TICKET)\b)/g
    while ((m = passengerName.exec(text)) !== null) {
      const name = m[1]
      const start = m.index + m[0].lastIndexOf(name)
      const end = start + name.length
      if (!intersectsLocked(start, end, locked) && isAllCapsPersonName(name)) {
        out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-1', type: 'PERSON', start, end, score: 0.995 })
      }
    }
    while ((m = namedOrCalled.exec(text)) !== null) {
      const name = m[2]
      const start = m.index + m[0].lastIndexOf(name)
      const end = start + name.length
      if (intersectsLocked(start, end, locked)) continue
      if (!isPersonSpanValid(text, start, end, name)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-2', type: 'PERSON', start, end, score: 0.86 })
    }

    // Role + Name cues: "analyst Liam", "engineer Sarah".
    const roleName = new RegExp(`\\b(?:analyst|engineer|developer|researcher|assistant|manager|consultant|officer|intern)\\s+(${PERSON_REFERENCE_PATTERN})\\b`, 'gi')
    while ((m = roleName.exec(text)) !== null) {
      const name = m[1]
      const start = m.index + m[0].lastIndexOf(name)
      const end = start + name.length
      if (intersectsLocked(start, end, locked)) continue
      if (!isPersonSpanValid(text, start, end, name)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-3', type: 'PERSON', start, end, score: 0.83 })
    }

    // Clause subject cue: "that Sarah joined...", "that Liam wrote...".
    const thatSubject = new RegExp(`\\bthat\\s+(${PERSON_REFERENCE_PATTERN})\\s+(is|was|has|had|works|worked|lives|lived|moved|joined|arrived|said|wrote)\\b`, 'g')
    while ((m = thatSubject.exec(text)) !== null) {
      const name = m[1]
      const verb = m[2].toLowerCase()
      if (!PERSON_SUBJECT_VERBS.has(verb)) continue
      const start = m.index + m[0].lastIndexOf(name)
      const end = start + name.length
      if (intersectsLocked(start, end, locked)) continue
      if (!isPersonSpanValid(text, start, end, name)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-4', type: 'PERSON', start, end, score: 0.81 })
    }

    const thatInOffice = new RegExp(`\\bthat\\s+(${PERSON_REFERENCE_PATTERN})\\s+in\\s+(?:the\\s+)?[A-Za-z' -]{0,40}\\boffice\\b`, 'gi')
    while ((m = thatInOffice.exec(text)) !== null) {
      const name = m[1]
      const start = m.index + m[0].indexOf(name)
      const end = start + name.length
      if (intersectsLocked(start, end, locked)) continue
      if (!isPersonSpanValid(text, start, end, name)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-5', type: 'PERSON', start, end, score: 0.8 })
    }

    PERSON_FULL_NAME_REGEX.lastIndex = 0
    const person = PERSON_FULL_NAME_REGEX
    while ((m = person.exec(text)) !== null) {
      const start = m.index
      const end = m.index + m[0].length
      if (intersectsLocked(start, end, locked)) continue
      if (!isPersonFullNameCandidateValid(text, start, end, m[0])) continue
      const parts = stripPersonTitle(m[0]).replace(/\./g, '').split(/\s+/).filter(Boolean)
      const hasBadPart = parts.some((p) => isPersonStopword(p))
      const orgish = hasOrgHint(m[0])
      if (hasBadPart || orgish) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-6', type: 'PERSON', start, end, score: 0.8 })
    }

    const greetingLead = new RegExp(`\\b(?:Hi|Hello|Dear)${INLINE_WS_PATTERN}(${PERSON_REFERENCE_PATTERN})(?=\\s|$|[),.;:"'”’])`, 'gi')
    while ((m = greetingLead.exec(text)) !== null) {
      const name = m[1]
      const start = m.index + m[0].lastIndexOf(name)
      const end = start + name.length
      if (intersectsLocked(start, end, locked)) continue
      if (!isPersonSpanValid(text, start, end, name)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-7', type: 'PERSON', start, end, score: 0.83 })
    }

    // Relationship context: "his son Brian", "their manager Daniel".
    const rel = new RegExp(`\\b(?:his|her|their)\\s+(son|daughter|colleague|manager|supervisor|friend)\\s+(${PERSON_REFERENCE_PATTERN})\\b`, 'gi')
    while ((m = rel.exec(text)) !== null) {
      const relation = m[1].toLowerCase()
      const name = m[2]
      if (!PERSON_REL_WORDS.has(relation)) continue
      const start = m.index + m[0].lastIndexOf(name)
      const end = start + name.length
      if (intersectsLocked(start, end, locked)) continue
      if (!isPersonSpanValid(text, start, end, name)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-8', type: 'PERSON', start, end, score: 0.84 })
    }

    // Communication verbs: "emailed Anna", "called Daniel", "spoke to Ravi".
    const comm = new RegExp(`\\b(emailed|called|met|contacted|messaged|spoke)\\s+(?:to\\s+)?(${PERSON_REFERENCE_PATTERN})\\b`, 'g')
    while ((m = comm.exec(text)) !== null) {
      const verb = m[1].toLowerCase()
      const name = m[2]
      if (!PERSON_CONTEXT_VERBS.has(verb)) continue
      const start = m.index + m[0].lastIndexOf(name)
      const end = start + name.length
      if (intersectsLocked(start, end, locked)) continue
      // Avoid partial replacement when a full name is present (e.g., "emailed Daniel Hughes").
      if (!name.includes(' ') && hasImmediateCapitalizedNextWord(text, end)) continue
      if (!isPersonSpanValid(text, start, end, name)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-9', type: 'PERSON', start, end, score: 0.82 })
    }

    // Self/owner intro: "my name is Nima", "his name is Brian".
    const intro = new RegExp(`\\b(my|his|her|their)\\s+name\\s+is\\s+(${PERSON_REFERENCE_PATTERN})\\b`, 'gi')
    while ((m = intro.exec(text)) !== null) {
      const name = m[2]
      const start = m.index + m[0].lastIndexOf(name)
      const end = start + name.length
      if (intersectsLocked(start, end, locked)) continue
      if (!isPersonSpanValid(text, start, end, name)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-10', type: 'PERSON', start, end, score: 0.85 })
    }

    // Relationship-owned intro: "wife's name is Julia", "partner's name is Dan".
    const introRelation = new RegExp(`\\b(?:wife|husband|partner|mother|father|brother|sister|friend|colleague|manager)['’]s\\s+name\\s+is\\s+(${PERSON_REFERENCE_PATTERN})\\b`, 'gi')
    while ((m = introRelation.exec(text)) !== null) {
      const name = m[1]
      const start = m.index + m[0].lastIndexOf(name)
      const end = start + name.length
      if (intersectsLocked(start, end, locked)) continue
      if (!isPersonSpanValid(text, start, end, name)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-11', type: 'PERSON', start, end, score: 0.84 })
    }

    // Subject form at sentence start: "Dan has ...", "Sofia works ...".
    const subjectLead = new RegExp(`(?:^|[.!?]\\s+)(${PERSON_REFERENCE_PATTERN})\\s+(is|was|has|had|works|worked|lives|lived|moved|joined|arrived|said|wrote)\\b`, 'g')
    while ((m = subjectLead.exec(text)) !== null) {
      const name = m[1]
      const verb = m[2].toLowerCase()
      if (!PERSON_SUBJECT_VERBS.has(verb)) continue
      const start = m.index + m[0].lastIndexOf(name)
      const end = start + name.length
      if (intersectsLocked(start, end, locked)) continue
      if (!isPersonSpanValid(text, start, end, name)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-12', type: 'PERSON', start, end, score: 0.8 })
    }

    const conversationalFrom = new RegExp(`\\b(?:notes|message|comment)${INLINE_WS_PATTERN}from${INLINE_WS_PATTERN}((?:${PERSON_FULL_NAME_PATTERN}|${NAME_TOKEN_PATTERN}))\\b`, 'gi')
    while ((m = conversationalFrom.exec(text)) !== null) {
      const name = m[1]
      const start = m.index + m[0].lastIndexOf(name)
      const end = start + name.length
      if (intersectsLocked(start, end, locked)) continue
      if (hasOrgHint(name) || isStreetLikePhrase(name) || isIgnoredEntityPhrase(name)) continue
      if (!isPersonSpanValid(text, start, end, name)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-13', type: 'PERSON', start, end, score: 0.88 })
    }

    const leadingFromAt = new RegExp(`(?:^|[.!?]\\s+)From${INLINE_WS_PATTERN}(${PERSON_REFERENCE_PATTERN})${INLINE_WS_PATTERN}at\\b`, 'g')
    while ((m = leadingFromAt.exec(text)) !== null) {
      const name = m[1]
      const start = m.index + m[0].lastIndexOf(name)
      const end = start + name.length
      if (intersectsLocked(start, end, locked)) continue
      if (!isPersonSpanValid(text, start, end, name)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-14', type: 'PERSON', start, end, score: 0.89 })
    }

    const quotedName = new RegExp(`[\"“]((?:${PERSON_FULL_NAME_PATTERN}|${PERSON_DOUBLE_INITIAL_LAST_PATTERN}|${PERSON_INITIAL_LAST_PATTERN}|${PERSON_FIRST_INITIAL_PATTERN}))(?=\\s|$|[\"”])`, 'g')
    while ((m = quotedName.exec(text)) !== null) {
      const name = m[1]
      const start = m.index + m[0].lastIndexOf(name)
      const end = start + name.length
      if (intersectsLocked(start, end, locked)) continue
      if (hasOrgHint(name) || isStreetLikePhrase(name) || isIgnoredEntityPhrase(name)) continue
      if (!isPersonSpanValid(text, start, end, name)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-15', type: 'PERSON', start, end, score: 0.84 })
    }
  }

  if (enabled.has('PERSON')) {
    const singlePersonPossessive = /(?<![\w.])([A-Z][a-z'’-]{2,})\s+(?:presented|submitted|shared|sent|reviewed)\s+(?:her|his|their)\b/g
    let singlePerson
    while ((singlePerson = singlePersonPossessive.exec(text)) !== null) {
      const candidate = singlePerson[1]
      const start = singlePerson.index
      const end = start + candidate.length
      const lower = candidate.toLowerCase()
      if (intersectsLocked(start, end, locked)) continue
      if (NON_PERSON_NAME_WORDS.has(lower) || COMMON_LOCATION_WORDS.has(lower)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-16', type: 'PERSON', start, end, score: 0.86 })
    }
  }

  if (enabled.has('ORG')) {
    const org = new RegExp(`\\b${ORG_WORD_PATTERN}(?:${INLINE_WS_PATTERN}${ORG_WORD_PATTERN}){0,5}(?:${INLINE_WS_PATTERN}P(?:te|ty)\\.?${INLINE_WS_PATTERN}Ltd\\.?|${INLINE_WS_PATTERN}(?:Ltd\\.?|Limited|Inc\\.?|LLC|Corp\\.?|GmbH|PLC|LLP|LP|AG|SA|NV|BV|SARL|Consulting|Initiative|University|Lab|Labs|Institute|Instituto|School|Faculty|Foundation|Alliance|Group|Network|Agency|Council|Bank|Office|Department|Systems?|Analytics|Research))\\b`, 'g')
    let m
    while ((m = org.exec(text)) !== null) {
      if (m[0].includes(' from ')) continue
      if (isIgnoredEntityPhrase(m[0]) || hasIgnoredEntityContext(text, m.index)) continue
      if (intersectsLocked(m.index, m.index + m[0].length, locked)) continue
      const first = (m[0].split(/\s+/)[0] || '').toLowerCase()
      if (FIELD_LABEL_WORDS.has(first)) continue
      if (TABULAR_CONTEXT_HINT_WORDS.has(first)) continue
      if (isLikelyCodeIdentifier(m[0])) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-17', type: 'ORG', start: m.index, end: m.index + m[0].length, score: 0.75 })
    }

    const orgDepartmental = new RegExp(`\\b(?:Department|Institute|School|Faculty|Centre|Center)${INLINE_WS_PATTERN}(?:of|for)${INLINE_WS_PATTERN}${ORG_WORD_PATTERN}(?:${INLINE_WS_PATTERN}${ORG_WORD_PATTERN}){0,5}\\b`, 'g')
    while ((m = orgDepartmental.exec(text)) !== null) {
      if (isIgnoredEntityPhrase(m[0])) continue
      if (intersectsLocked(m.index, m.index + m[0].length, locked)) continue
      if (isLikelyCodeIdentifier(m[0])) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-18', type: 'ORG', start: m.index, end: m.index + m[0].length, score: 0.93 })
    }

    const orgLeading = new RegExp(`\\b(?:University|Institute|Instituto|Lab|Labs)${INLINE_WS_PATTERN}(?:(?:of|for|de|del)${INLINE_WS_PATTERN})?${ORG_WORD_PATTERN}(?:${INLINE_WS_PATTERN}${ORG_WORD_PATTERN}){0,4}\\b`, 'g')
    while ((m = orgLeading.exec(text)) !== null) {
      if (isIgnoredEntityPhrase(m[0]) || hasIgnoredEntityContext(text, m.index)) continue
      if (intersectsLocked(m.index, m.index + m[0].length, locked)) continue
      const first = (m[0].split(/\s+/)[0] || '').toLowerCase()
      if (FIELD_LABEL_WORDS.has(first)) continue
      if (isLikelyCodeIdentifier(m[0])) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-19', type: 'ORG', start: m.index, end: m.index + m[0].length, score: 0.91 })
    }

    const orgExtended = new RegExp(`\\b${ORG_WORD_PATTERN}(?:${INLINE_WS_PATTERN}${ORG_WORD_PATTERN}){0,5}${INLINE_WS_PATTERN}(?:Lab|Labs|Research|Initiative|Alliance|Group|Institute|Network|Foundation|Analytics)\\b`, 'g')
    while ((m = orgExtended.exec(text)) !== null) {
      if (isIgnoredEntityPhrase(m[0]) || hasIgnoredEntityContext(text, m.index)) continue
      if (intersectsLocked(m.index, m.index + m[0].length, locked)) continue
      const first = (m[0].split(/\s+/)[0] || '').toLowerCase()
      if (FIELD_LABEL_WORDS.has(first)) continue
      if (isLikelyCodeIdentifier(m[0])) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-20', type: 'ORG', start: m.index, end: m.index + m[0].length, score: 0.82 })
    }

    const orgTech = /\b[A-Z][\w&'-]*(?:\s+[A-Z][\w&'-]*){0,3}\s(?:AI|GenAI|Cloud|Security|Platform|Systems?|Services?|Solutions?|Teams|Drive|Jira|Workspace|Suite)\b/g
    while ((m = orgTech.exec(text)) !== null) {
      if (isIgnoredEntityPhrase(m[0]) || hasIgnoredEntityContext(text, m.index)) continue
      if (intersectsLocked(m.index, m.index + m[0].length, locked)) continue
      const first = (m[0].split(/\s+/)[0] || '').toLowerCase()
      if (FIELD_LABEL_WORDS.has(first)) continue
      if (isLikelyCodeIdentifier(m[0])) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-21', type: 'ORG', start: m.index, end: m.index + m[0].length, score: 0.9 })
    }

    // Context-aware single-token organisations:
    // "working in Google", "joined Databricks", "at Anthropic".
    const orgContextualSingle = /\b(?:at|with|for|from|of|into|joined|joining|works(?:\s+at)?|worked(?:\s+at)?|working(?:\s+at)?|employed(?:\s+at)?|company|organisation|organization)\s+([A-Z][A-Za-z0-9&.'’-]{2,}|[A-Z]{2,})\b/g
    while ((m = orgContextualSingle.exec(text)) !== null) {
      const candidate = m[1]
      const start = m.index + m[0].lastIndexOf(candidate)
      const end = start + candidate.length
      const prefix = text.slice(Math.max(0, m.index - 40), start).toLowerCase()
      if (hasIgnoredEntityContext(text, start)) continue
      if (intersectsLocked(start, end, locked)) continue
      if (/\b(?:notes|message|comment)\s+from\s+$/.test(prefix)) continue
      const lower = candidate.toLowerCase()
      if (FIELD_LABEL_WORDS.has(lower)) continue
      if (PERSON_STOPWORDS.has(lower)) continue
      if (TABULAR_CONTEXT_HINT_WORDS.has(lower)) continue
      if (STREET_SUFFIXES.has(lower)) continue
      if (COMMON_LOCATION_WORDS.has(lower)) continue
      if (PERSON_REL_WORDS.has(lower)) continue
      if (ORG_CONTEXT_WORDS.has(lower)) continue
      if (isLikelyCodeIdentifier(candidate)) continue
      if (STREET_SUFFIXES.has(nextWordAfter(text, end))) continue
      if (hasImmediateCapitalizedNextWord(text, end) && !ORG_HINT_WORDS.has(lower) && !ORG_SUFFIX_WORDS.has(lower)) continue
      const line = getLineAt(text, start)
      if (isLikelyHeadingLine(line)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-22', type: 'ORG', start, end, score: 0.86 })
    }

    const orgContextualAt = new RegExp(`(?<!\\w)@${INLINE_WS_PATTERN}(${ORG_WORD_PATTERN}(?:${INLINE_WS_PATTERN}${ORG_WORD_PATTERN}){0,3})`, 'g')
    while ((m = orgContextualAt.exec(text)) !== null) {
      const candidate = m[1]
      const start = m.index + m[0].lastIndexOf(candidate)
      const end = start + candidate.length
      if (hasIgnoredEntityContext(text, start)) continue
      if (intersectsLocked(start, end, locked)) continue
      const lower = candidate.toLowerCase()
      if (FIELD_LABEL_WORDS.has(lower)) continue
      if (PERSON_STOPWORDS.has(lower)) continue
      if (TABULAR_CONTEXT_HINT_WORDS.has(lower)) continue
      if (STREET_SUFFIXES.has(lower) || STREET_PREFIX_WORDS.has(lower)) continue
      if (COMMON_LOCATION_WORDS.has(lower)) continue
      if (PERSON_REL_WORDS.has(lower)) continue
      if (ORG_CONTEXT_WORDS.has(lower)) continue
      if (isLikelyCodeIdentifier(candidate)) continue
      if (isStreetLikePhrase(candidate) || isIgnoredEntityPhrase(candidate)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-23', type: 'ORG', start, end, score: 0.87 })
    }

    const orgParenthetical = new RegExp(`\\((${ORG_WORD_PATTERN}(?:${INLINE_WS_PATTERN}${ORG_WORD_PATTERN}){0,3})\\)`, 'g')
    while ((m = orgParenthetical.exec(text)) !== null) {
      const candidate = m[1]
      const start = m.index + m[0].indexOf(candidate)
      const end = start + candidate.length
      if (hasIgnoredEntityContext(text, start)) continue
      if (intersectsLocked(start, end, locked)) continue
      const lower = candidate.toLowerCase()
      if (FIELD_LABEL_WORDS.has(lower)) continue
      if (PERSON_STOPWORDS.has(lower)) continue
      if (TABULAR_CONTEXT_HINT_WORDS.has(lower)) continue
      if (STREET_SUFFIXES.has(lower) || STREET_PREFIX_WORDS.has(lower)) continue
      if (COMMON_LOCATION_WORDS.has(lower)) continue
      if (isLikelyCodeIdentifier(candidate)) continue
      if (isStreetLikePhrase(candidate) || isIgnoredEntityPhrase(candidate)) continue
      if (hasImmediateCapitalizedNextWord(text, end) && !ORG_HINT_WORDS.has(lower) && !ORG_SUFFIX_WORDS.has(lower)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-24', type: 'ORG', start, end, score: 0.84 })
    }

    const transportBrand = /\b[A-Z][A-Za-z]*(?:rail|west|air|transport|group)[A-Za-z]*\b/gi
    while ((m = transportBrand.exec(text)) !== null) {
      const candidate = m[0]
      const start = m.index
      const end = start + candidate.length
      if (intersectsLocked(start, end, locked)) continue
      if (isIgnoredEntityPhrase(candidate) || isStreetLikePhrase(candidate)) continue
      if (isLikelyCodeIdentifier(candidate)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-25', type: 'ORG', start, end, score: 0.83 })
    }

    const ampersandProfessionalOrg = new RegExp(`\\b${ORG_WORD_PATTERN}(?:${INLINE_WS_PATTERN}${ORG_WORD_PATTERN}){0,3}${INLINE_WS_PATTERN}&${INLINE_WS_PATTERN}(?:Partners|PARTNERS|Associates|ASSOCIATES|Company|COMPANY|Co\\.?|CO\\.?|Sons|SONS|Group|GROUP)\\b`, "g")
    while ((m = ampersandProfessionalOrg.exec(text)) !== null) {
      const candidate = m[0]
      const start = m.index
      const end = start + candidate.length
      if (intersectsLocked(start, end, locked)) continue
      if (isIgnoredEntityPhrase(candidate) || isStreetLikePhrase(candidate)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-26', type: 'ORG', start, end, score: 0.92 })
    }

    const ampersandContextualOrg = new RegExp(`\\b${ORG_WORD_PATTERN}(?:${INLINE_WS_PATTERN}${ORG_WORD_PATTERN}){0,2}${INLINE_WS_PATTERN}&${INLINE_WS_PATTERN}${ORG_WORD_PATTERN}(?:${INLINE_WS_PATTERN}${ORG_WORD_PATTERN}){0,2}\\b`, 'g')
    const blockedAmpersandPhrases = new Set(['health & safety', 'research & development', 'terms & conditions', 'sales & marketing', 'profit & loss'])
    while ((m = ampersandContextualOrg.exec(text)) !== null) {
      const candidate = m[0]
      const start = m.index
      const end = start + candidate.length
      if (intersectsLocked(start, end, locked)) continue
      if (blockedAmpersandPhrases.has(candidate.toLowerCase())) continue
      const prefix = text.slice(Math.max(0, start - 90), start)
      const suffix = text.slice(end, Math.min(text.length, end + 50))
      const hasOrgContext = /\b(?:from|met|with|hired|engaged|instructed|client|vendor|supplier)\b[^.!?]*$/i.test(prefix)
        || /^\s+(?:announced|published|filed|signed|reported|acquired|launched|sent|reviewed|issued)\b/i.test(suffix)
      if (!hasOrgContext) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-27', type: 'ORG', start, end, score: 0.9 })
    }

    const subjectOrg = /(?<![\w.])([A-Z][A-Za-z0-9'’-]{2,})\s+((?:announced|published|presented|reported|released|launched)\s+its\b|(?:acquired|merged|invested|supplied)\b)/g
    while ((m = subjectOrg.exec(text)) !== null) {
      const candidate = m[1]
      const start = m.index
      const end = start + candidate.length
      const lower = candidate.toLowerCase()
      if (intersectsLocked(start, end, locked)) continue
      if (NON_PERSON_NAME_WORDS.has(lower) || COMMON_LOCATION_WORDS.has(lower)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-28', type: 'ORG', start, end, score: 0.88 })
    }

    const dottedLegalOrg = new RegExp(`\\b[A-Z][A-Za-z0-9.-]*(?:${INLINE_WS_PATTERN}[A-Z][A-Za-z0-9&.'’-]*){0,5}(?:${INLINE_WS_PATTERN}P(?:te|ty)\\.?${INLINE_WS_PATTERN}Ltd\\.?|${INLINE_WS_PATTERN}(?:Ltd\\.?|Limited|Inc\\.?|LLC|Corp\\.?|GmbH|PLC|LLP|LP|AG|SA|NV|BV|SARL))\\b`, 'g')
    while ((m = dottedLegalOrg.exec(text)) !== null) {
      const candidate = m[0]
      const start = m.index
      const end = start + candidate.length
      if (intersectsLocked(start, end, locked)) continue
      if (isIgnoredEntityPhrase(candidate) || isStreetLikePhrase(candidate)) continue
      if (isLikelyCodeIdentifier(candidate)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-29', type: 'ORG', start, end, score: 0.9 })
    }

    const paymentProvider = /\b(?:Apple Pay|Google Pay|Visa|Mastercard|Amex|American Express|PayPal|Stripe|Square|Adyen)\b/gi
    while ((m = paymentProvider.exec(text)) !== null) {
      const start = m.index
      const end = start + m[0].length
      if (intersectsLocked(start, end, locked)) continue
      if (providerFollowedByMaskedCard(end)) continue
      out.push({ provenance: 'heuristic', ruleId: 'detectHeuristics.candidate-30', type: 'ORG', start, end, score: 0.9 })
    }
  }

  return out
}

function detectLateLocationCues(text, locked = []) {
  const out = []
  const locationCue = /\b(?:from|in|at|location\s+called)\s+([A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,}){0,2})\b/g
  let m
  while ((m = locationCue.exec(text)) !== null) {
    const place = m[1]
    const idx = m.index + m[0].lastIndexOf(place)
    const end = idx + place.length
    if (intersectsLocked(idx, end, locked)) continue
    if (isPersonStopword(place)) continue
    if (isProtectedRegionPhrase(place)) continue
    if (hasOrgHint(place)) continue
    out.push({ provenance: 'heuristic', ruleId: 'detectLateLocationCues.candidate-1', type: 'ADDRESS', start: idx, end, score: 0.69 })
  }
  return out
}

function detectTrailingPersonTail(text, enabled, locked = []) {
  if (!enabled.has('PERSON')) return []
  const out = []
  const pattern = new RegExp(`(?:[\"“]|note${INLINE_WS_PATTERN}[\"“])((?:${PERSON_FULL_NAME_PATTERN}|${PERSON_DOUBLE_INITIAL_LAST_PATTERN}|${PERSON_INITIAL_LAST_PATTERN}|${PERSON_FIRST_INITIAL_PATTERN}))\\s*$`, 'i')
  const m = pattern.exec(text)
  if (!m) return out
  const name = m[1]
  const start = m.index + m[0].lastIndexOf(name)
  const end = start + name.length
  if (intersectsLocked(start, end, locked)) return out
  if (hasOrgHint(name) || isStreetLikePhrase(name) || isIgnoredEntityPhrase(name)) return out
  const cleaned = stripPersonTitle(name).replace(/\\s+/g, ' ')
  const parts = cleaned.split(' ')
  if (parts.length < 2 || parts.length > 3) return out
  const loweredParts = parts.map((part) => part.toLowerCase().replace(/\\.$/, ''))
  if (loweredParts.some((part) => NON_PERSON_NAME_WORDS.has(part))) return out
  if (hasIgnoredEntityContext(text, start) || hasOrgPrefixContext(text, start)) return out
  out.push({ provenance: 'heuristic', ruleId: 'detectTrailingPersonTail.candidate-1', type: 'PERSON', start, end, score: 0.83 })
  return out
}

function detectUsernames(text, enabled, locked = []) {
  if (!enabled.has('USERNAME')) return []
  const out = []

  AT_USERNAME_REGEX.lastIndex = 0
  let m
  while ((m = AT_USERNAME_REGEX.exec(text)) !== null) {
    const start = m.index
    const end = start + m[0].length
    if (intersectsLocked(start, end, locked)) continue
    if (insideExistingToken(text, start, end) || insideFilePath(text, start, end)) continue
    out.push({ provenance: 'heuristic', ruleId: 'detectUsernames.candidate-1', type: 'USERNAME', start, end, score: 0.97 })
  }

  LABELED_USERNAME_REGEX.lastIndex = 0
  while ((m = LABELED_USERNAME_REGEX.exec(text)) !== null) {
    const handle = m[1] || m[2]
    if (USERNAME_CONTEXT_BLOCK_WORDS.has(String(handle || '').toLowerCase().replace(/^@/, ''))) continue
    if (isApiKeyValue(handle)) continue
    const start = m.index + m[0].lastIndexOf(handle)
    const end = start + handle.length
    if (intersectsLocked(start, end, locked)) continue
    if (insideExistingToken(text, start, end) || insideFilePath(text, start, end)) continue
    out.push({ provenance: 'heuristic', ruleId: 'detectUsernames.candidate-2', type: 'USERNAME', start, end, score: 0.975 })
  }

  return out
}

function detectPersonFromOrganisationPattern(text, enabled, locked = []) {
  const out = []
  const personEnabled = enabled.has('PERSON')
  const orgEnabled = enabled.has('ORG')
  if (!personEnabled && !orgEnabled) return out

  const pattern = new RegExp(`\\b(${PERSON_REFERENCE_PATTERN})${INLINE_WS_PATTERN}from${INLINE_WS_PATTERN}(${ORG_WORD_PATTERN}(?:${INLINE_WS_PATTERN}${ORG_WORD_PATTERN}){0,6}(?:${INLINE_WS_PATTERN}P(?:te|ty)${INLINE_WS_PATTERN}Ltd\\.?|${INLINE_WS_PATTERN}(?:Ltd\\.?|Limited|Inc\\.?|LLC|Corp\\.?|GmbH|PLC|LLP|LP|AG|SA|NV|BV|SARL|Consulting|University|Bank|Council|Office|Agency|Department|School|Faculty|Lab|Labs|Research|Initiative|Alliance|Group|Institute|Instituto|Network|Foundation|Systems?|Analytics)))\\b`, 'g')
  let m
  while ((m = pattern.exec(text)) !== null) {
    const person = m[1]
    const org = m[2].trim()
    const personStart = m.index + m[0].indexOf(person)
    const personEnd = personStart + person.length
    const orgStart = m.index + m[0].indexOf(org)
    const orgEnd = orgStart + org.length

    // Ignore cases like "Anna Carter from Org", where captured person would be "Carter".
    const prevRaw = text.slice(0, personStart).match(/([A-Za-z]+)\W*$/)?.[1] || ''
    const precededByCapitalizedName = /^[A-Z][a-z]{2,}$/.test(prevRaw)

    if (personEnabled && !precededByCapitalizedName && !intersectsLocked(personStart, personEnd, locked) && isPersonSpanValid(text, personStart, personEnd, person)) {
      out.push({ provenance: 'heuristic', ruleId: 'detectPersonFromOrganisationPattern.candidate-1', type: 'PERSON', start: personStart, end: personEnd, score: 0.9 })
    }

    if (orgEnabled && !intersectsLocked(orgStart, orgEnd, locked)) {
      const first = (org.split(/\s+/)[0] || '').toLowerCase()
      if (!FIELD_LABEL_WORDS.has(first)) {
        out.push({ provenance: 'heuristic', ruleId: 'detectPersonFromOrganisationPattern.candidate-2', type: 'ORG', start: orgStart, end: orgEnd, score: 0.92 })
      }
    }
  }

  return out
}

function resolveOverlaps(detections) {
  const ranked = [...detections].sort((a, b) => {
    const priorityA = ENTITY_PRIORITY[a.type] ?? 99
    const priorityB = ENTITY_PRIORITY[b.type] ?? 99
    if (priorityA !== priorityB) return priorityA - priorityB
    const lenA = a.end - a.start
    const lenB = b.end - b.start
    if (lenA !== lenB) return lenB - lenA
    if (a.score !== b.score) return b.score - a.score
    if (a.start !== b.start) return a.start - b.start
    return a.end - b.end
  })

  const chosen = []
  for (const d of ranked) {
    const overlap = chosen.some((c) => !(d.end <= c.start || d.start >= c.end))
    if (!overlap) chosen.push(d)
  }

  return chosen.sort((a, b) => a.start - b.start || a.end - b.end)
}

function mergeAddressBlocks(text, detections) {
  const ordered = [...detections].sort((a, b) => a.start - b.start || a.end - b.end)
  const merged = []
  let i = 0
  while (i < ordered.length) {
    const current = ordered[i]
    if (current.type !== 'ADDRESS') {
      merged.push(current)
      i += 1
      continue
    }
    let start = current.start
    let end = current.end
    let score = current.score
    let j = i + 1
    while (j < ordered.length) {
      const next = ordered[j]
      if (next.type !== 'ADDRESS') break
      const bridge = text.slice(end, next.start)
      if (!/^(?:\s|,|\r?\n)+$/.test(bridge)) break
      end = next.end
      score = Math.max(score, next.score)
      j += 1
    }
    const tail = text.slice(end)
    const country = /^(?:\s*(?:,|\r?\n)\s*)(Singapore|United Kingdom|UK|England and Wales|France|Spain|Germany|Italy|Netherlands|Portugal|United States|USA|European Union)\b/i.exec(tail)
    if (country) end += country[0].length
    merged.push({ ...current, start, end, score })
    i = j
  }
  return merged
}

function overlapsAny(det, chosen) {
  return chosen.some((c) => !(det.end <= c.start || det.start >= c.end))
}

function makeToken(type, index, style) {
  const meta = TOKEN_META[type] || { label: type, emoji: '🔒' }
  if (style === 'emoji') {
    return `[${meta.emoji} ${meta.label} ${index}]`
  }
  return `[${meta.label} ${index}]`
}

function canonicalEntityKey(type, value) {
  return `${type}:${normalizeEntityValue(type, value)}`
}

function sensitivityForType(type) {
  if (['API_KEY', 'PRIVATE_KEY', 'CONNECTION_STRING', 'CREDIT_CARD', 'BANK_ACCOUNT', 'CRYPTO_WALLET'].includes(type)) return 'critical'
  if (['GOVERNMENT_ID', 'EMPLOYEE_ID', 'PHONE', 'EMAIL', 'ADDRESS', 'IP_ADDRESS', 'COORDINATE'].includes(type)) return 'high'
  if (['PERSON', 'ORG', 'DATE', 'USERNAME', 'FILE_PATH', 'URL'].includes(type)) return 'medium'
  return 'medium'
}

function categoryForType(type) {
  if (['API_KEY', 'PRIVATE_KEY', 'CONNECTION_STRING', 'CRYPTO_WALLET'].includes(type)) return 'secret'
  if (['CREDIT_CARD', 'BANK_ACCOUNT', 'TRANSACTION_ID', 'INVOICE_NUMBER'].includes(type)) return 'financial'
  if (['IP_ADDRESS', 'URL', 'FILE_PATH', 'ANALYTICS_ID'].includes(type)) return 'technical'
  if (['GOVERNMENT_ID', 'EMPLOYEE_ID', 'BOOKING_REFERENCE', 'TICKET_REFERENCE', 'ORDER_ID', 'COMPANY_REGISTRATION_NUMBER'].includes(type)) return 'identifier'
  return 'personal'
}

function detectorSourceForType(type) {
  if (['API_KEY', 'PRIVATE_KEY', 'CONNECTION_STRING', 'CRYPTO_WALLET'].includes(type)) return 'secret-pattern'
  if (['PERSON', 'ORG'].includes(type)) return 'context-heuristic'
  if (['ADDRESS', 'PHONE'].includes(type)) return 'context-pattern'
  return 'pattern'
}


const TASK_CONTEXTS = {
  ai_prompt: {
    label: 'AI prompt sharing',
    preserve: new Set(['DATE', 'ORG']),
    minimise: new Set(['PERSON', 'EMAIL', 'PHONE', 'ADDRESS', 'GOVERNMENT_ID', 'EMPLOYEE_ID', 'API_KEY', 'PRIVATE_KEY', 'BANK_ACCOUNT', 'CREDIT_CARD', 'CONNECTION_STRING', 'CRYPTO_WALLET']),
  },
  external_document: {
    label: 'External document sharing',
    preserve: new Set(['DATE', 'INVOICE_NUMBER', 'ORDER_ID', 'TICKET_REFERENCE', 'BOOKING_REFERENCE']),
    minimise: new Set(['PERSON', 'EMAIL', 'PHONE', 'ADDRESS', 'GOVERNMENT_ID', 'BANK_ACCOUNT', 'CREDIT_CARD', 'API_KEY', 'PRIVATE_KEY']),
  },
  support_handoff: {
    label: 'Support handoff',
    preserve: new Set(['TICKET_REFERENCE', 'ORDER_ID', 'BOOKING_REFERENCE', 'DATE']),
    minimise: new Set(['PERSON', 'EMAIL', 'PHONE', 'ADDRESS', 'CREDIT_CARD', 'BANK_ACCOUNT', 'GOVERNMENT_ID', 'API_KEY', 'PRIVATE_KEY']),
  },
  developer_logs: {
    label: 'Developer log sharing',
    preserve: new Set(['IP_ADDRESS', 'URL', 'FILE_PATH', 'USERNAME', 'DATE']),
    minimise: new Set(['API_KEY', 'PRIVATE_KEY', 'CONNECTION_STRING', 'PASSWORD', 'EMAIL', 'PERSON', 'BANK_ACCOUNT', 'CREDIT_CARD']),
  },
}

function normalizeTaskContext(value) {
  const key = String(value || '').trim().toLowerCase().replace(/[\s-]+/g, '_')
  return Object.hasOwn(TASK_CONTEXTS, key) ? key : 'ai_prompt'
}

function disclosureActionForType(type, taskContext) {
  const policy = TASK_CONTEXTS[taskContext] || TASK_CONTEXTS.ai_prompt
  if (policy.minimise.has(type)) return 'replace'
  if (policy.preserve.has(type)) return 'replace_when_sensitive'
  if (sensitivityForType(type) === 'critical') return 'replace'
  if (sensitivityForType(type) === 'high') return 'replace'
  return 'review'
}

function disclosureReason(type, taskContext) {
  const policy = TASK_CONTEXTS[taskContext] || TASK_CONTEXTS.ai_prompt
  const taskLabel = policy.label
  const action = disclosureActionForType(type, taskContext)
  if (action === 'replace') return `${type.toLowerCase()} is normally unnecessary for ${taskLabel}`
  if (action === 'replace_when_sensitive') return `${type.toLowerCase()} may be useful context but can identify a person, account, or transaction`
  return `${type.toLowerCase()} should be reviewed against the destination and purpose`
}

function buildMinimumDisclosureSummary(entities, taskContext) {
  const policy = TASK_CONTEXTS[taskContext] || TASK_CONTEXTS.ai_prompt
  const actions = entities.reduce((acc, entity) => {
    const action = entity.recommended_action || disclosureActionForType(entity.type, taskContext)
    acc[action] = (acc[action] || 0) + 1
    return acc
  }, {})
  const bySensitivity = entities.reduce((acc, entity) => {
    acc[entity.sensitivity] = (acc[entity.sensitivity] || 0) + 1
    return acc
  }, {})
  return {
    task_context: taskContext,
    task_label: policy.label,
    total_entities: entities.length,
    critical_entities: bySensitivity.critical || 0,
    high_entities: bySensitivity.high || 0,
    medium_entities: bySensitivity.medium || 0,
    recommended_actions: actions,
    guidance: entities.length
      ? `Minimum-disclosure policy applied for ${policy.label}. Copy only the sanitised output unless a downstream system requires the original value.`
      : `No sensitive entities were found for ${policy.label}. Review manually before sharing highly confidential text.`,
  }
}

function canonicalAnalysisForDetection(d, original, replacement, taskContext = 'ai_prompt') {
  return {
    type: d.type,
    category: categoryForType(d.type),
    sensitivity: sensitivityForType(d.type),
    confidence: Number(d.score.toFixed(3)),
    source: detectorSourceForType(d.type),
    transformation: 'token_replacement',
    replacement,
    recommended_action: disclosureActionForType(d.type, taskContext),
    disclosure_reason: disclosureReason(d.type, taskContext),
    reason: `${categoryForType(d.type)} ${d.type.toLowerCase()} matched by ${detectorSourceForType(d.type)}`,
    span: { start: d.start, end: d.end },
    length: original.length,
  }
}

function applyReplacements(text, detections, tokenStyle = 'standard', aliasMap = {}, taskContext = 'ai_prompt') {
  const counters = {}
  const stableMap = {}
  const entities = []
  const out = []
  let i = 0

  for (const d of detections) {
    const original = text.slice(d.start, d.end)
    const ownCanonical = canonicalEntityKey(d.type, original)
    const canonical = aliasMap[ownCanonical] || ownCanonical
    let replacement = stableMap[canonical]
    if (!replacement) {
      counters[d.type] = (counters[d.type] || 0) + 1
      replacement = makeToken(d.type, counters[d.type], tokenStyle)
      stableMap[canonical] = replacement
    }
    out.push(text.slice(i, d.start))
    out.push(replacement)
    const analysis = canonicalAnalysisForDetection(d, original, replacement, taskContext)
    entities.push({
      type: d.type,
      category: analysis.category,
      sensitivity: analysis.sensitivity,
      source: analysis.source,
      transformation: analysis.transformation,
      reason: analysis.reason,
      recommended_action: analysis.recommended_action,
      disclosure_reason: analysis.disclosure_reason,
      start: d.start,
      end: d.end,
      replacement,
      confidence: analysis.confidence,
      span: analysis.span,
      length: analysis.length,
    })
    i = d.end
  }

  out.push(text.slice(i))
  const raw = out.join('')
  // Defensive cleanup: if a UK postcode fragment survives right after a location token,
  // collapse it to the location token to avoid leakage (e.g. "Location 11 4AB").
  const cleaned = raw
    .replace(/(\[(?:📍\s*)?Location\s+\d+\])\s+[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b/g, '$1')
    .replace(/(\[(?:📍\s*)?Location\s+\d+\])\s+\d\s+[A-Z]{2}\b/g, '$1')
    .replace(/(\[[^\]\n]*\d+\])(?:\s+\1)+/g, '$1')
  return {
    anonymized_text: cleaned,
    entities,
    counts: counters,
    analysis: {
      schema_version: '2026-08-18',
      entities,
      summary: buildMinimumDisclosureSummary(entities, taskContext),
    },
  }
}

const PRONOUN_REVERSE_MAP = {
  she: 'he',
  he: 'she',
  him: 'her',
  her: 'him',
  his: 'her',
  hers: 'his',
}
const PRONOUN_REVERSE_REGEX = /\b(hers|his|him|her|she|he)\b/gi
const PRONOUN_PROTECTED_REGEX = /```[\s\S]*?```|`[^`\n]+`|\[[^\]\n]{1,120}\]|\bhttps?:\/\/[^\s]+\b|\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/gi
const PRONOUN_ENGLISH_HINTS = new Set(Object.keys(PRONOUN_REVERSE_MAP))
const NON_POSSESSIVE_HER_FOLLOWERS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'being', 'but', 'by',
  'can', 'could', 'did', 'do', 'does', 'for', 'from', 'had', 'has', 'have',
  'if', 'in', 'into', 'is', 'may', 'might', 'must', 'nor', 'not', 'of', 'on',
  'or', 'should', 'than', 'that', 'the', 'their', 'them', 'then', 'there',
  'these', 'they', 'this', 'those', 'to', 'was', 'were', 'will', 'with', 'would',
  'yesterday', 'today', 'tomorrow', 'now', 'later', 'soon', 'here', 'back', 'again', 'via',
])

function applyCaseStyle(source, target) {
  if (!source) return target
  if (source === source.toUpperCase()) return target.toUpperCase()
  if (source === source.toLowerCase()) return target.toLowerCase()
  const isTitleCase = source[0] === source[0].toUpperCase() && source.slice(1) === source.slice(1).toLowerCase()
  if (isTitleCase) return target[0].toUpperCase() + target.slice(1).toLowerCase()
  return target
}

function replacementForReversedPronoun(segment, match, offset) {
  const lowered = match.toLowerCase()
  if (lowered === 'her') {
    const tail = segment.slice(offset + match.length)
    const nextMatch = tail.match(/^\s+([A-Za-zÀ-ÖØ-öø-ÿ']+)/)
    const nextWord = nextMatch ? nextMatch[1].toLowerCase() : ''
    return nextWord && !NON_POSSESSIVE_HER_FOLLOWERS.has(nextWord) ? 'his' : 'him'
  }
  return PRONOUN_REVERSE_MAP[lowered] || match
}

function reverseGenderedPronouns(text) {
  const input = String(text || '')
  const replacePronouns = (segment) => segment.replace(PRONOUN_REVERSE_REGEX, (match, ...args) => {
    const replacement = replacementForReversedPronoun(segment, match, args[args.length - 2])
    if (!replacement) return match
    return applyCaseStyle(match, replacement)
  })

  let out = ''
  let lastIndex = 0
  PRONOUN_PROTECTED_REGEX.lastIndex = 0
  let match
  while ((match = PRONOUN_PROTECTED_REGEX.exec(input)) !== null) {
    out += replacePronouns(input.slice(lastIndex, match.index))
    out += match[0]
    lastIndex = match.index + match[0].length
  }
  out += replacePronouns(input.slice(lastIndex))
  return out
}

function previousWord(text, index) {
  const head = text.slice(0, index)
  const m = head.match(/([A-Za-zÀ-ÖØ-öø-ÿ]+)\W*$/)
  return m ? m[1].toLowerCase() : ''
}

function nextWord(text, endIndex) {
  const tail = text.slice(endIndex)
  const m = tail.match(/^\W*([A-Za-zÀ-ÖØ-öø-ÿ]+)/)
  return m ? m[1].toLowerCase() : ''
}

function buildPersonCoreferenceLinks(text, detections) {
  const parsedPeople = detections
    .filter((d) => d.type === 'PERSON')
    .map((d) => {
      const raw = text.slice(d.start, d.end).trim()
      const cleaned = stripPersonTitle(raw).trim()
      const signature = personSignature(cleaned)
      if (!signature) return null
      return {
        raw,
        cleaned,
        canonical: canonicalEntityKey('PERSON', cleaned),
        ...signature,
      }
    })
    .filter(Boolean)

  const fullNames = parsedPeople.filter((entry) => entry.kind === 'full')
  if (fullNames.length === 0) {
    return { additions: [], aliasMap: {} }
  }

  const firstNameMap = new Map()
  const lastNameMap = new Map()
  const initialLastMap = new Map()
  const firstLastInitialMap = new Map()
  const ambiguousFirst = new Set()
  const ambiguousLast = new Set()
  const ambiguousInitialLast = new Set()
  const ambiguousFirstLastInitial = new Set()

  for (const full of fullNames) {
    const firstExisting = firstNameMap.get(full.first)
    if (!firstExisting) {
      firstNameMap.set(full.first, full.canonical)
    } else if (firstExisting !== full.canonical) {
      ambiguousFirst.add(full.first)
    }

    const initialKey = `${full.first[0]}:${full.last}`
    const initialExisting = initialLastMap.get(initialKey)
    if (!initialExisting) {
      initialLastMap.set(initialKey, full.canonical)
    } else if (initialExisting !== full.canonical) {
      ambiguousInitialLast.add(initialKey)
    }

    const firstInitialKey = `${full.first}:${full.last[0]}`
    const firstInitialExisting = firstLastInitialMap.get(firstInitialKey)
    if (!firstInitialExisting) {
      firstLastInitialMap.set(firstInitialKey, full.canonical)
    } else if (firstInitialExisting !== full.canonical) {
      ambiguousFirstLastInitial.add(firstInitialKey)
    }

    const lastExisting = lastNameMap.get(full.last)
    if (!lastExisting) {
      lastNameMap.set(full.last, full.canonical)
    } else if (lastExisting !== full.canonical) {
      ambiguousLast.add(full.last)
    }
  }

  for (const key of ambiguousFirst) firstNameMap.delete(key)
  for (const key of ambiguousLast) lastNameMap.delete(key)
  for (const key of ambiguousInitialLast) initialLastMap.delete(key)
  for (const key of ambiguousFirstLastInitial) firstLastInitialMap.delete(key)

  const aliasMap = {}
  for (const [name, canonical] of firstNameMap.entries()) {
    aliasMap[canonicalEntityKey('PERSON', name)] = canonical
  }
  for (const [name, canonical] of lastNameMap.entries()) {
    aliasMap[canonicalEntityKey('PERSON', name)] = canonical
  }
  for (const person of parsedPeople) {
    let canonical = null
    if (person.kind === 'initial_last') {
      canonical = initialLastMap.get(`${person.firstInitial}:${person.last}`)
    } else if (person.kind === 'first_initial') {
      canonical = firstLastInitialMap.get(`${person.first}:${person.lastInitial}`)
    }
    if (!canonical) continue
    aliasMap[canonicalEntityKey('PERSON', person.cleaned)] = canonical
    aliasMap[canonicalEntityKey('PERSON', person.raw)] = canonical
  }

  const additions = []
  const seenSpans = new Set(detections.filter((d) => d.type === 'PERSON').map((d) => `${d.start}:${d.end}`))

  for (const regex of [new RegExp(`\\b${PERSON_INITIAL_LAST_PATTERN}${PERSON_BOUNDARY_PATTERN}`, 'g'), new RegExp(`\\b${PERSON_FIRST_INITIAL_PATTERN}${PERSON_BOUNDARY_PATTERN}`, 'g')]) {
    regex.lastIndex = 0
    let aliasMatch
    while ((aliasMatch = regex.exec(text)) !== null) {
      const token = aliasMatch[0]
      const start = aliasMatch.index
      const end = start + token.length
      const spanKey = `${start}:${end}`
      if (seenSpans.has(spanKey)) continue
      const signature = personSignature(stripPersonTitle(token).trim())
      if (!signature) continue
      let canonical = null
      if (signature.kind === 'initial_last') {
        canonical = initialLastMap.get(`${signature.firstInitial}:${signature.last}`)
      } else if (signature.kind === 'first_initial') {
        canonical = firstLastInitialMap.get(`${signature.first}:${signature.lastInitial}`)
      }
      if (!canonical) continue
      if (intersectsLocked(start, end, detections)) continue
      if (!isPersonSpanValid(text, start, end, token)) continue
      aliasMap[canonicalEntityKey('PERSON', token)] = canonical
      additions.push({ provenance: 'coreference', ruleId: 'buildPersonCoreferenceLinks.candidate-1', type: 'PERSON', start, end, score: 0.8 })
      seenSpans.add(spanKey)
    }
  }

  PERSON_SINGLE_NAME_REGEX.lastIndex = 0
  const singleName = PERSON_SINGLE_NAME_REGEX
  let m
  while ((m = singleName.exec(text)) !== null) {
    const token = m[0]
    const lower = token.toLowerCase()
    if (!firstNameMap.has(lower) && !lastNameMap.has(lower)) continue
    if (COMMON_CITY_WORDS.has(lower)) continue
    if (isPersonStopword(token)) continue
    if (ORG_HINT_WORDS.has(lower)) continue
    if (TECH_BLOCK_WORDS.has(lower)) continue
    if (token.length < 3) continue

    const start = m.index
    const end = start + token.length
    if (intersectsLocked(start, end, detections)) continue

    const prev = previousWord(text, start)
    const next = nextWord(text, end)
    if (STREET_SUFFIXES.has(prev) || STREET_SUFFIXES.has(next)) continue
    if (ORG_HINT_WORDS.has(next) || ORG_HINT_WORDS.has(prev)) continue

    additions.push({ provenance: 'coreference', ruleId: 'buildPersonCoreferenceLinks.candidate-2', type: 'PERSON', start, end, score: 0.79 })
  }

  return { additions, aliasMap }
}

const CORE_PRE_PLUGIN_TYPES = new Set(['EMAIL', 'URL', 'CONNECTION_STRING'])
const SECRET_PLUGIN_TYPES = new Set(['API_KEY', 'CRYPTO_WALLET', 'ANALYTICS_ID', 'PRIVATE_KEY', 'CREDIT_CARD', 'GOVERNMENT_ID', 'BANK_ACCOUNT'])
const ID_PLUGIN_TYPES = new Set(['COMPANY_REGISTRATION_NUMBER', 'INVOICE_NUMBER', 'EMPLOYEE_ID', 'BOOKING_REFERENCE', 'TICKET_REFERENCE', 'ORDER_ID', 'TRANSACTION_ID'])
const PHONE_PLUGIN_TYPES = new Set(['PHONE'])
const ADDRESS_PLUGIN_TYPES = new Set(['ADDRESS'])
const PERSON_ORG_PLUGIN_TYPES = new Set(['PERSON', 'ORG'])

function collectStageHits(text, enabled, structured, targetTypes) {
  const active = new Set([...targetTypes].filter((type) => enabled.has(type)))
  if (enabled.has('URL') && (targetTypes.has('URL') || targetTypes.has('CONNECTION_STRING'))) {
    active.add('CONNECTION_STRING')
  }
  if (active.size === 0) return []
  return [
    ...structured.filter((d) => active.has(d.type)),
    ...detectRegex(text, active),
  ]
}

function contextGuardDetector() {
  // Context guarding runs inside detector predicates (heading/table suppression, protected regions),
  // so this plugin is intentionally non-emitting.
  return []
}

function secretDetector(text, enabled, structured) {
  return collectStageHits(text, enabled, structured, SECRET_PLUGIN_TYPES)
}

function idDetector(text, enabled, structured) {
  return collectStageHits(text, enabled, structured, ID_PLUGIN_TYPES)
}

function phoneDetector(text, enabled, structured) {
  return collectStageHits(text, enabled, structured, PHONE_PLUGIN_TYPES)
}

function addressDetector(text, enabled, structured) {
  return collectStageHits(text, enabled, structured, ADDRESS_PLUGIN_TYPES)
}

function personOrgDetector(text, enabled, structured, resolved) {
  const active = new Set([...enabled].filter((type) => PERSON_ORG_PLUGIN_TYPES.has(type)))
  if (active.size === 0) return []
  const base = collectStageHits(text, enabled, structured, PERSON_ORG_PLUGIN_TYPES)
  const heuristics = detectHeuristics(text, active, [...resolved, ...base])
  const tail = detectTrailingPersonTail(text, enabled, [...resolved, ...base, ...heuristics])
  const fromOrg = detectPersonFromOrganisationPattern(text, enabled, [...resolved, ...base, ...heuristics, ...tail])
  return [...base, ...heuristics, ...tail, ...fromOrg]
}

const DETECTOR_PLUGINS = [
  { name: 'ContextGuardDetector', detect: (text, enabled, structured, resolved) => contextGuardDetector(text, enabled, structured, resolved) },
  { name: 'SecretDetector', detect: (text, enabled, structured) => secretDetector(text, enabled, structured) },
  { name: 'IdDetector', detect: (text, enabled, structured) => idDetector(text, enabled, structured) },
  { name: 'PhoneDetector', detect: (text, enabled, structured) => phoneDetector(text, enabled, structured) },
  { name: 'AddressDetector', detect: (text, enabled, structured) => addressDetector(text, enabled, structured) },
  { name: 'PersonOrgDetector', detect: (text, enabled, structured, resolved) => personOrgDetector(text, enabled, structured, resolved) },
]

function runPipeline(text, entityTypes, options = {}, shadow = null) {
  const tokenStyle = options.tokenStyle === 'emoji' ? 'emoji' : 'standard'
  const taskContext = normalizeTaskContext(options.taskContext || options.task_context)
  const reversePronouns = options.reversePronouns === true
  const enabled = new Set(entityTypes.filter((t) => SUPPORTED.has(t)))
  const structured = detectStructuredFields(text, enabled)
  const resolved = []
  const addStage = (detections) => {
    const candidates = shadow ? detections.map(enrichCandidate).filter((candidate) => {
      const decision = contextualDecision(text, candidate, shadow.contexts, shadow.orgPolicy)
      shadow.decisions.push({ ...candidate, ...decision })
      return decision.action !== 'keep'
    }) : detections
    const stage = resolveOverlaps(candidates)
    for (const det of stage) {
      if (!overlapsAny(det, resolved)) resolved.push(det)
    }
  }

  // Priority order:
  // Email -> URL/Connection -> SecretDetector -> IdDetector -> IP -> PhoneDetector -> AddressDetector
  // -> Date -> PersonOrgDetector -> late location cues -> Username -> Coordinate -> File Path.
  addStage(collectStageHits(text, enabled, structured, CORE_PRE_PLUGIN_TYPES))
  for (const pluginName of ['ContextGuardDetector', 'SecretDetector', 'IdDetector']) {
    const plugin = DETECTOR_PLUGINS.find((item) => item.name === pluginName)
    if (plugin) addStage(plugin.detect(text, enabled, structured, resolved))
  }
  addStage([
    ...collectStageHits(text, enabled, structured, new Set(['IP_ADDRESS'])),
  ])
  for (const pluginName of ['PhoneDetector', 'AddressDetector']) {
    const plugin = DETECTOR_PLUGINS.find((item) => item.name === pluginName)
    if (plugin) addStage(plugin.detect(text, enabled, structured, resolved))
  }
  addStage(collectStageHits(text, enabled, structured, new Set(['DATE'])))
  if (shadow) {
    if (shadow.includeRoleCandidates) addStage(roleCandidates(text).filter(c => enabled.has(c.type)))
  }
  {
    const plugin = DETECTOR_PLUGINS.find((item) => item.name === 'PersonOrgDetector')
    if (plugin) addStage(plugin.detect(text, enabled, structured, resolved))
  }
  addStage([
    ...(enabled.has('ADDRESS') ? detectLateLocationCues(text, resolved) : []),
  ])
  addStage([
    ...collectStageHits(text, enabled, structured, new Set(['USERNAME'])),
    ...detectUsernames(text, enabled, resolved),
  ])
  addStage([
    ...collectStageHits(text, enabled, structured, new Set(['COORDINATE'])),
  ])
  addStage([
    ...collectStageHits(text, enabled, structured, new Set(['FILE_PATH'])),
  ])

  if (shadow) addStage(shadow.modelCandidates)

  const coref = enabled.has('PERSON') ? buildPersonCoreferenceLinks(text, resolved) : { additions: [], aliasMap: {} }
  addStage(coref.additions)

  const mergedResolved = mergeAddressBlocks(text, resolved)
  mergedResolved.sort((a, b) => a.start - b.start || a.end - b.end)
  const replaced = applyReplacements(text, mergedResolved, tokenStyle, coref.aliasMap, taskContext)
  const transformedText = reversePronouns && shouldApplyPronounReversal(text)
    ? reverseGenderedPronouns(replaced.anonymized_text)
    : replaced.anonymized_text
  return { ...replaced, anonymized_text: transformedText, cta_visaprep: IMMIGRATION.test(text) }
}

// Deliberately not configurable through the production HTTP handler.
export function anonymizeText(text, entityTypes, options = {}) {
  return runPipeline(text, entityTypes, options)
}

export function shadowAnonymizeText(text, entityTypes, options = {}) {
  const shadow = {
    contexts: protectedContexts(text, options.includeRoleCandidates === true),
    orgPolicy: options.orgPolicy === 'contextual' ? 'contextual' : 'strict',
    includeRoleCandidates: options.includeRoleCandidates === true,
    modelCandidates: validateModelCandidates(text, entityTypes.filter(type => SUPPORTED.has(type)), options.modelCandidates || []),
    decisions: [],
  }
  const result = runPipeline(text, entityTypes, options, shadow)
  return { ...result, shadow: { decisions: shadow.decisions } }
}
