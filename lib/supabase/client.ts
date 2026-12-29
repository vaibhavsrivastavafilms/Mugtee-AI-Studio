'use client'

import { createBrowserClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'

import { logAuthConfigDiagnostics } from '@/lib/auth/log-auth-config'
import {
  dedupeCookiesKeepLast,
  parseDocumentCookies,
  supabaseCookieDomain,
} from '@/lib/supabase/cookie-domain'
import { getSupabasePublicEnv } from '@/lib/supabase/env'

let browserClient: SupabaseClient | undefined
let warnedMissingEnv = false
let loggedConfigOnce = false

function warnMissingEnvOnce(): void {
  if (warnedMissingEnv) return
  warnedMissingEnv = true
  if (process.env.NODE_ENV !== 'production') {
    logAuthConfigDiagnostics('supabase-missing')
    console.error(
      '[supabase] Missing NEXT_PUBLIC_SUPABASE_URL and/or anon/publishable key — auth disabled'
    )
  }
}

function logConfigOnce(): void {
  if (loggedConfigOnce) return
  loggedConfigOnce = true
  logAuthConfigDiagnostics('supabase-client')
}

/** True when public Supabase env vars are present (safe at call time, not module scope). */
export function isSupabaseBrowserConfigured(): boolean {
  return getSupabasePublicEnv() !== null
}

/**
 * Singleton browser client — one auth listener surface for the app.
 * Returns null when env is missing (never throws at import or init).
 */
export function createSupabaseBrowserClient(): SupabaseClient | null {
  if (browserClient) return browserClient

  logConfigOnce()

  const env = getSupabasePublicEnv()
  if (!env) {
    warnMissingEnvOnce()
    return null
  }

  try {
    // Session cookie apex + www dono par ek (Domain=.mugtee.in), warna
    // www par login aur apex par "Login karo" wala project-save bug aata hai.
    const domain =
      typeof window !== 'undefined'
        ? supabaseCookieDomain(window.location.hostname)
        : undefined
    browserClient = createBrowserClient(env.url, env.anonKey, {
      cookieOptions: domain ? { domain } : undefined,
      cookies: {
        getAll() {
          return dedupeCookiesKeepLast(
            parseDocumentCookies(
              typeof document !== 'undefined' ? document.cookie : ''
            )
          )
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            const parts = [`${name}=${encodeURIComponent(value)}`]
            if (options?.maxAge != null) parts.push(`Max-Age=${options.maxAge}`)
            if (options?.expires)
              parts.push(`Expires=${new Date(options.expires).toUTCString()}`)
            parts.push(`Path=${options?.path || '/'}`)
            const cookieDomain = options?.domain || domain
            if (cookieDomain) parts.push(`Domain=${cookieDomain}`)
            if (options?.sameSite)
              parts.push(
                `SameSite=${String(options.sameSite).replace(/^./, (c) => c.toUpperCase())}`
              )
            if (options?.secure) parts.push('Secure')
            document.cookie = parts.join('; ')
            // Purani host-only cookie saaf karo taaki duplicate naam na rahe.
            if (cookieDomain) {
              document.cookie = `${name}=; Max-Age=0; Path=${options?.path || '/'}`
            }
          })
        },
      },
    })
    return browserClient
  } catch (e) {
    warnMissingEnvOnce()
    if (process.env.NODE_ENV !== 'production') {
      console.error('[supabase] Browser client init failed:', (e as Error)?.message || e)
    }
    return null
  }
}
