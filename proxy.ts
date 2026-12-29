import { NextResponse, type NextRequest } from 'next/server'

import {
  APP_ROUTE_LOGIN_FALLBACK,
  isProtectedPath,
  isPublicPath,
  loginRedirectUrl,
} from '@/lib/auth/public-routes'
import {
  MUGTEE_MODE_COOKIE,
  POST_LOGIN_REDIRECT_COOKIE,
  resolvePostLoginRedirect,
} from '@/lib/auth/post-login-redirect'
import { buildOAuthCallbackUrl, hasOAuthCode } from '@/lib/auth/oauth-code'
import {
  cloneWithPathname,
  legacyStudioPathname,
} from '@/lib/shell/legacy-studio-redirect'
import { v7LegacyRedirectPath } from '@/lib/shell/v7-legacy-redirect'
import {
  createMiddlewareSupabaseClient,
  mergeSupabaseResponseCookies,
} from '@/lib/supabase/middleware'
import { NO_LOGIN_MODE } from '@/lib/auth/no-login'

/** Login wale page jo no-login mode mein seedha studio bhejte hain. */
const LOGIN_PATHS = new Set([
  '/login',
  '/signin',
  '/auth',
  '/auth/login',
  '/auth/signup',
  '/auth/unavailable',
  '/auth/forgot-password',
])

/** Supabase PKCE code must be exchanged at /auth/callback — never on app routes. */
function oauthCodeRedirect(request: NextRequest): NextResponse | null {
  const { pathname, searchParams } = request.nextUrl
  if (pathname === '/auth/callback') return null
  if (!hasOAuthCode(searchParams)) return null

  const target = buildOAuthCallbackUrl(
    request.nextUrl.origin,
    pathname,
    new URLSearchParams(searchParams.toString())
  )
  return NextResponse.redirect(target)
}

function v7LegacyRedirect(request: NextRequest): NextResponse | null {
  const targetPath = v7LegacyRedirectPath(request.nextUrl.pathname)
  if (!targetPath) return null
  return NextResponse.redirect(cloneWithPathname(request, targetPath))
}

function legacyStudioPathRedirect(request: NextRequest): NextResponse | null {
  const { pathname, searchParams } = request.nextUrl
  const targetPath = legacyStudioPathname(pathname)
  if (!targetPath) return null

  const url = cloneWithPathname(request, targetPath)

  if (pathname === '/studio/quick-cut' || pathname.startsWith('/studio/quick-cut/')) {
    url.searchParams.set('mode', 'quick')
  } else if (pathname === '/create' || pathname === '/dashboard') {
    if (!searchParams.has('mode')) url.searchParams.set('mode', 'quick')
  }

  for (const [key, value] of searchParams.entries()) {
    if (key === 'mode' && url.searchParams.has('mode')) continue
    url.searchParams.set(key, value)
  }

  return NextResponse.redirect(url)
}

function passThroughWithPathname(request: NextRequest, pathname: string): NextResponse {
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-pathname', pathname)
  return NextResponse.next({ request: { headers: requestHeaders } })
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  // Safety bypass: Next internals and static files must never hit auth middleware.
  // Matcher exclusions are not always reliable across dev/build modes.
  if (
    pathname.startsWith('/_next/') ||
    pathname === '/favicon.ico' ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml' ||
    pathname === '/manifest.json' ||
    pathname === '/sw.js' ||
    /\.[a-z0-9]+$/i.test(pathname)
  ) {
    return NextResponse.next()
  }

  const v7Redirect = v7LegacyRedirect(request)
  if (v7Redirect) return v7Redirect

  const legacyRedirect = legacyStudioPathRedirect(request)
  if (legacyRedirect) return legacyRedirect

  const oauthRedirect = oauthCodeRedirect(request)
  if (oauthRedirect) return oauthRedirect

  // No-login mode: login page studio bhejo, baaki sab bina session khule.
  if (NO_LOGIN_MODE) {
    if (LOGIN_PATHS.has(pathname)) {
      const next = request.nextUrl.searchParams.get('next')
      const target =
        next && next.startsWith('/') && !next.startsWith('//') && !LOGIN_PATHS.has(next)
          ? next
          : APP_ROUTE_LOGIN_FALLBACK
      return NextResponse.redirect(new URL(target, request.url))
    }
    return passThroughWithPathname(request, pathname)
  }

  try {
    const { supabase, response: supabaseResponse } = createMiddlewareSupabaseClient(
      request,
      pathname
    )

    if (pathname.startsWith('/api/')) {
      // API par bhi session refresh pakka — warna access token expire
      // hone ke baad project-save/panel signed-in user ko guest samajh
      // kar project account mein save hi nahi karta tha.
      if (supabase) await supabase.auth.getUser()
      return supabaseResponse
    }

    let user: { id: string } | null = null
    if (supabase) {
      const { data, error } = await supabase.auth.getUser()
      if (error && process.env.NODE_ENV !== 'production') {
        console.warn('[proxy] supabase.auth.getUser:', error.message)
      }
      user = data.user
    }

    // Signed-in users should not see the login form again after OAuth.
    if (pathname === '/signin') {
      const loginUrl = new URL('/auth/login', request.url)
      loginUrl.search = request.nextUrl.search
      return NextResponse.redirect(loginUrl)
    }

    if (user && (pathname === '/login' || pathname === '/auth/login')) {
      const next = resolvePostLoginRedirect({
        nextParam: request.nextUrl.searchParams.get('next'),
        redirectCookie: request.cookies.get(POST_LOGIN_REDIRECT_COOKIE)?.value,
        modeCookie: request.cookies.get(MUGTEE_MODE_COOKIE)?.value,
        fallback: APP_ROUTE_LOGIN_FALLBACK,
      })
      const redirectResponse = NextResponse.redirect(new URL(next, request.url))
      redirectResponse.cookies.set(POST_LOGIN_REDIRECT_COOKIE, '', { path: '/', maxAge: 0 })
      redirectResponse.cookies.set(MUGTEE_MODE_COOKIE, '', { path: '/', maxAge: 0 })
      mergeSupabaseResponseCookies(redirectResponse, supabaseResponse)
      return redirectResponse
    }

    if (isPublicPath(pathname)) {
      return supabaseResponse
    }

    if (!user && isProtectedPath(pathname)) {
      const loginUrl = new URL(loginRedirectUrl(pathname), request.url)
      return NextResponse.redirect(loginUrl)
    }

    return supabaseResponse
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[proxy] invocation failed:', message)

    if (isPublicPath(pathname)) {
      return passThroughWithPathname(request, pathname)
    }

    if (isProtectedPath(pathname)) {
      const loginUrl = new URL(loginRedirectUrl(pathname), request.url)
      return NextResponse.redirect(loginUrl)
    }

    return passThroughWithPathname(request, pathname)
  }
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.ico|feedback\\.html|manifest\\.json|sw\\.js|\\.well-known|robots\\.txt|sitemap\\.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|html|json|js|txt|xml|webmanifest|map)$).*)',
  ],
}
