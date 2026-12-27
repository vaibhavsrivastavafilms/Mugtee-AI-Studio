// Controlled free beta guard: guest/free render-scene seema per IP per din.
// In-memory hai (serverless instance tak) — beta ke liye kaafi, paisa/quota
// behisaab nahi bhadkega. Paid plan par ye seema nahi lagti.
const WINDOW_MS = 24 * 60 * 60 * 1000
export const FREE_SCENE_LIMIT_PER_DAY = 21 // ~3 video (7 scene/video) retry ke saath
const hits = new Map<string, number[]>()
export function checkFreeBetaLimit(ip: string): { ok: boolean; used: number; limit: number } {
  const now = Date.now()
  const arr = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS)
  if (arr.length >= FREE_SCENE_LIMIT_PER_DAY) { hits.set(ip, arr); return { ok: false, used: arr.length, limit: FREE_SCENE_LIMIT_PER_DAY } }
  arr.push(now); hits.set(ip, arr)
  return { ok: true, used: arr.length, limit: FREE_SCENE_LIMIT_PER_DAY }
}
export function clientIp(req: Request): string {
  return (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown'
}
