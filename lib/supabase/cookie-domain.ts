/**
 * Shared session cookie domain (29 Dec 2026 project-save fix).
 *
 * Wajah: login/session cookie host-only banti thi. www.mugtee.in par
 * signed-in user jab /my-projects kholta tha to woh apex mugtee.in par
 * redirect hota tha, cookie wahan jaati hi nahi thi — panel "Login karo"
 * aur 0 project dikhata tha, generated project account mein dikhta nahi tha.
 *
 * Fix: mugtee.in ke har host (apex + www) par session cookie
 * Domain=.mugtee.in ke saath set ho, taaki dono host ek hi session dekhein.
 * Doosre host (localhost, preview) par domain nahi lagta.
 */
export function supabaseCookieDomain(
  hostname: string | null | undefined
): string | undefined {
  const host = (hostname || '').trim().toLowerCase().split(':')[0]
  if (host === 'mugtee.in' || host.endsWith('.mugtee.in')) return '.mugtee.in'
  return undefined
}

/**
 * Purani host-only cookie aur nayi domain cookie ek hi naam se dono aa
 * sakti hain. Browser purani (host-only) pehle bhejta hai, nayi baad mein —
 * isliye har naam ki aakhri value rakho, purani stale value nahi.
 */
export function dedupeCookiesKeepLast(
  cookies: { name: string; value: string }[]
): { name: string; value: string }[] {
  const byName = new Map<string, string>()
  for (const cookie of cookies) byName.set(cookie.name, cookie.value)
  return Array.from(byName, ([name, value]) => ({ name, value }))
}

/** document.cookie string ko {name,value} list mein todo (browser client). */
export function parseDocumentCookies(
  raw: string
): { name: string; value: string }[] {
  if (!raw) return []
  return raw
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const eq = part.indexOf('=')
      if (eq === -1) return { name: part, value: '' }
      return {
        name: part.slice(0, eq),
        value: decodeURIComponent(part.slice(eq + 1)),
      }
    })
}
