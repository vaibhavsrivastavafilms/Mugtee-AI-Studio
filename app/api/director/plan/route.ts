import { NextResponse } from 'next/server'
import { TREND_TOPICS, type Mode } from '@/lib/mugtee-studio/pipeline'
import { writeScript } from '@/lib/mugtee-studio/script-engine'
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}))
  const mode: Mode = ['video', 'series', 'ad', 'trend'].includes(b.mode) ? b.mode : 'video'
  const idea = mode === 'trend' && !b.idea ? TREND_TOPICS[new Date().getDate() % TREND_TOPICS.length] : String(b.idea || '')
  if (!idea.trim()) return NextResponse.json({ error: 'Ek line mein idea likho.' }, { status: 400 })
  // Character sirf tab bhejo jab user ne khud chuna ho; warna script engine
  // topic ke hisaab se chunta hai (Geeta par Krishna-Arjun, robot har jagah nahi).
  const character = b.characterCustom && b.character?.name ? {
    name: String(b.character.name).slice(0, 40),
    look: String(b.character.look || '').slice(0, 160),
    voice: String(b.character.voice || 'Hindi, dost jaisi awaaz').slice(0, 80),
  } : null
  // Har call par naya seed = har baar alag script. Test ke liye seed bheja ja sakta hai.
  const seed = Number.isFinite(b.seed) ? Number(b.seed) : undefined
  const plan = writeScript(idea, mode, { character, aspect: b.aspect === '16:9' ? '16:9' : '9:16', seed, durationSec: [8, 16, 24, 32].includes(Number(b.durationSec)) ? Number(b.durationSec) : undefined })
  return NextResponse.json({ plan })
}
export async function GET() { return NextResponse.json({ topics: TREND_TOPICS }) }
