import { NextResponse } from 'next/server'
import { makePlan, TREND_TOPICS, type Mode } from '@/lib/mugtee-studio/pipeline'
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}))
  const mode: Mode = ['video', 'series', 'ad', 'trend'].includes(b.mode) ? b.mode : 'video'
  const idea = mode === 'trend' && !b.idea ? TREND_TOPICS[new Date().getDate() % TREND_TOPICS.length] : String(b.idea || '')
  if (!idea.trim()) return NextResponse.json({ error: 'Ek line mein idea likho.' }, { status: 400 })
  const character = {
    name: String(b.character?.name || 'Mugtee').slice(0, 40),
    look: String(b.character?.look || 'black-gold hooded robot, gold cat ears').slice(0, 160),
    voice: String(b.character?.voice || 'Hindi, dost jaisi awaaz').slice(0, 80),
  }
  return NextResponse.json({ plan: makePlan(idea, mode, character, b.aspect === '16:9' ? '16:9' : '9:16') })
}
export async function GET() { return NextResponse.json({ topics: TREND_TOPICS }) }
