import original from './fixtures.mjs'
import safety from './adversarial.mjs'
import expanded from './expanded.mjs'
export const types = ['PERSON','ORG','EMAIL','PHONE','ADDRESS','DATE','URL','API_KEY','PRIVATE_KEY','CREDIT_CARD','GOVERNMENT_ID','USERNAME','IP_ADDRESS','COMPANY_REGISTRATION_NUMBER','EMPLOYEE_ID','INVOICE_NUMBER','BOOKING_REFERENCE','TICKET_REFERENCE','ORDER_ID','TRANSACTION_ID','BANK_ACCOUNT','CRYPTO_WALLET']
export const corpus = [...original, ...safety, ...expanded].map(f => ({...f,split:f.split || 'dev',orgPolicy:f.orgPolicy || (f.policy === 'contextual-org' ? 'contextual' : 'strict')}))
