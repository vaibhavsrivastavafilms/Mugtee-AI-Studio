import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  dedupeCookiesKeepLast,
  parseDocumentCookies,
  supabaseCookieDomain,
} from '@/lib/supabase/cookie-domain'

describe('supabaseCookieDomain', () => {
  it('apex aur www dono par shared domain deta hai', () => {
    assert.equal(supabaseCookieDomain('mugtee.in'), '.mugtee.in')
    assert.equal(supabaseCookieDomain('www.mugtee.in'), '.mugtee.in')
    assert.equal(supabaseCookieDomain('www.mugtee.in:443'), '.mugtee.in')
  })

  it('localhost aur preview host par domain nahi lagata', () => {
    assert.equal(supabaseCookieDomain('localhost'), undefined)
    assert.equal(supabaseCookieDomain('mugtee-git-x.vercel.app'), undefined)
    assert.equal(supabaseCookieDomain('notmugtee.in'), undefined)
    assert.equal(supabaseCookieDomain(null), undefined)
    assert.equal(supabaseCookieDomain(undefined), undefined)
  })
})

describe('dedupeCookiesKeepLast', () => {
  it('ek naam ki aakhri (nayi domain) value rakhta hai, purani host-only nahi', () => {
    const out = dedupeCookiesKeepLast([
      { name: 'sb-x-auth-token', value: 'purana-host-only' },
      { name: 'doosri', value: '1' },
      { name: 'sb-x-auth-token', value: 'naya-domain' },
    ])
    assert.deepEqual(out, [
      { name: 'sb-x-auth-token', value: 'naya-domain' },
      { name: 'doosri', value: '1' },
    ])
  })
})

describe('parseDocumentCookies', () => {
  it('document.cookie ko naam-value mein todta hai', () => {
    assert.deepEqual(parseDocumentCookies('a=1; b=hello%20world'), [
      { name: 'a', value: '1' },
      { name: 'b', value: 'hello world' },
    ])
    assert.deepEqual(parseDocumentCookies(''), [])
  })
})
