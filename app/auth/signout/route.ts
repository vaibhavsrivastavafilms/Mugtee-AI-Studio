import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

import {
  dedupeCookiesKeepLast,
  supabaseCookieDomain,
} from '@/lib/supabase/cookie-domain'
import { getSupabasePublicEnv } from '@/lib/supabase/env'

async function handle(request: NextRequest) {
  const response = NextResponse.redirect(new URL('/auth/login', request.url))

  const env = getSupabasePublicEnv()
  if (env) {
    const supabase = createServerClient(env.url, env.anonKey, {
      cookies: {
        getAll() {
          return dedupeCookiesKeepLast(request.cookies.getAll())
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, supabaseCookieDomain(request.nextUrl.hostname) ? { ...options, domain: supabaseCookieDomain(request.nextUrl.hostname) } : options)
          })
          Object.entries(headers).forEach(([key, value]) => {
            response.headers.set(key, value)
          })
        },
      },
    })

    await supabase.auth.signOut()
  }

  return response
}

export { handle as GET, handle as POST }