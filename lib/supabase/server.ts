import { cookies, headers } from 'next/headers'
import { createServerClient, type CookieOptions } from '@supabase/ssr'

import {
  dedupeCookiesKeepLast,
  supabaseCookieDomain,
} from '@/lib/supabase/cookie-domain'
import { getSupabasePublicEnv } from '@/lib/supabase/env'

export type SupabaseServerClient = ReturnType<typeof createServerClient>

/**
 * Request-time Supabase client with cookie bridge.
 * Uses getSupabasePublicEnv() — never reads env at module scope.
 */
export async function createSupabaseServerClient(): Promise<SupabaseServerClient> {
  const env = getSupabasePublicEnv()
  if (!env) {
    throw new Error(
      '[supabase] Missing NEXT_PUBLIC_SUPABASE_URL and/or anon/publishable key'
    )
  }

  const cookieStore = await cookies()
  // Session cookie apex + www dono par ek (Domain=.mugtee.in) — warna
  // www login apex /my-projects par "Login karo" dikhata tha.
  const domain = supabaseCookieDomain((await headers()).get('host'))
  return createServerClient(env.url, env.anonKey, {
    cookieOptions: domain ? { domain } : undefined,
    cookies: {
      async getAll() {
        return dedupeCookiesKeepLast((await cookieStore).getAll())
      },
      async setAll(
        cookiesToSet: { name: string; value: string; options: CookieOptions }[],
        _headers: Record<string, string>
      ) {
        try {
          const store = await cookieStore
          cookiesToSet.forEach(({ name, value, options }) =>
            store.set(name, value, domain ? { ...options, domain } : options)
          )
        } catch {
          // Server Components cannot write cookies — middleware refreshes them.
        }
      },
    },
  })
}

/** Returns null instead of throwing when Supabase public env is absent. */
export async function tryCreateSupabaseServerClient(): Promise<SupabaseServerClient | null> {
  const env = getSupabasePublicEnv()
  if (!env) return null

  const cookieStore = await cookies()
  // Session cookie apex + www dono par ek (Domain=.mugtee.in) — warna
  // www login apex /my-projects par "Login karo" dikhata tha.
  const domain = supabaseCookieDomain((await headers()).get('host'))
  return createServerClient(env.url, env.anonKey, {
    cookieOptions: domain ? { domain } : undefined,
    cookies: {
      async getAll() {
        return dedupeCookiesKeepLast((await cookieStore).getAll())
      },
      async setAll(
        cookiesToSet: { name: string; value: string; options: CookieOptions }[],
        _headers: Record<string, string>
      ) {
        try {
          const store = await cookieStore
          cookiesToSet.forEach(({ name, value, options }) =>
            store.set(name, value, domain ? { ...options, domain } : options)
          )
        } catch {
          // Server Components cannot write cookies — middleware refreshes them.
        }
      },
    },
  })
}
