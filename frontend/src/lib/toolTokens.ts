export type DetectorKey =
  | 'person'
  | 'organisation'
  | 'email'
  | 'phone'
  | 'date'
  | 'address'
  | 'ip'
  | 'secret'
  | 'id'
  | 'invoice'
  | 'username'

export type TokenType =
  | 'Person'
  | 'Organisation'
  | 'Email'
  | 'Phone'
  | 'Date'
  | 'Address'
  | 'IP'
  | 'Secret'
  | 'ID'
  | 'Invoice'
  | 'Username'

export const DETECTOR_TO_BACKEND_ENTITY: Record<DetectorKey, string[]> = {
  person: ['PERSON'],
  organisation: ['ORG'],
  email: ['EMAIL'],
  phone: ['PHONE'],
  date: ['DATE'],
  address: ['ADDRESS'],
  ip: ['IP_ADDRESS'],
  secret: ['API_KEY', 'PRIVATE_KEY', 'CREDIT_CARD', 'BANK_ACCOUNT', 'CRYPTO_WALLET'],
  id: ['GOVERNMENT_ID', 'COMPANY_REGISTRATION_NUMBER', 'EMPLOYEE_ID'],
  invoice: ['INVOICE_NUMBER', 'BOOKING_REFERENCE', 'TICKET_REFERENCE', 'ORDER_ID', 'TRANSACTION_ID'],
  username: ['USERNAME'],
}

export const BACKEND_LABEL_TO_UI: Record<string, TokenType> = {
  PERSON: 'Person',
  ORGANISATION: 'Organisation',
  ORGANIZATION: 'Organisation',
  ORG: 'Organisation',
  EMAIL: 'Email',
  PHONE: 'Phone',
  ADDRESS: 'Address',
  LOCATION: 'Address',
  DATE: 'Date',
  IP: 'IP',
  IP_ADDRESS: 'IP',
  API_KEY: 'Secret',
  PRIVATE_KEY: 'Secret',
  CREDIT_CARD: 'Secret',
  BANK_ACCOUNT: 'Secret',
  CRYPTO_WALLET: 'Secret',
  GOVERNMENT_ID: 'ID',
  COMPANY_REGISTRATION_NUMBER: 'ID',
  EMPLOYEE_ID: 'ID',
  INVOICE_NUMBER: 'Invoice',
  ORDER_ID: 'Invoice',
  BOOKING_REFERENCE: 'Invoice',
  TICKET_REFERENCE: 'Invoice',
  TRANSACTION_ID: 'Invoice',
  USERNAME: 'Username',
}

export function normalizeBackendLabel(rawLabel: string) {
  return String(rawLabel || '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[_-]+/g, '_')
    .toUpperCase()
}

export function canonicalizeBackendTokens(value: string) {
  if (!value) return ''

  const convertedUnderscore = value.replace(/\[([A-Z_]+)_(\d+)\]/g, (full, rawLabel: string, index: string) => {
    const mapped = BACKEND_LABEL_TO_UI[normalizeBackendLabel(rawLabel)]
    return mapped ? `[${mapped} ${index}]` : full
  })

  return convertedUnderscore.replace(/\[([A-Za-z][A-Za-z _-]+)\s+(\d+)\]/g, (full, rawLabel: string, index: string) => {
    const normalized = normalizeBackendLabel(rawLabel)
    const mapped = BACKEND_LABEL_TO_UI[normalized] || BACKEND_LABEL_TO_UI[normalized.replace(/\s+/g, '_')]
    return mapped ? `[${mapped} ${index}]` : full
  })
}
