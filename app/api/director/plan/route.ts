import { NextResponse } from 'next/server'
import { TREND_TOPICS, type Mode } from '@/lib/mugtee-studio/pipeline'
import { writeScript } from '@/lib/mugtee-studio/script-engine'
import { geminiScript } from '@/lib/mugtee-studio/gemini.server'
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}))
  const mode: Mode = ['video', 'series', 'ad', 'trend', 'documentary'].includes(b.mode) ? b.mode : 'video'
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
  // Documentary hamesha Landscape 16:9, samay 2/5/8/11 minute.
  // Baaki mode mein vertical/landscape aur 8/16/24/32 second.
  const isDoc = mode === 'documentary'
  const durationSec = isDoc
    ? ([120, 300, 480, 660].includes(Number(b.durationSec)) ? Number(b.durationSec) : undefined)
    : ([8, 16, 24, 32].includes(Number(b.durationSec)) ? Number(b.durationSec) : undefined)
  const plan = writeScript(idea, mode, { character, aspect: isDoc ? '16:9' : b.aspect === '16:9' ? '16:9' : '9:16', seed, durationSec, videoType: b.videoType })
  // Gemini brain (Vaibhav, 28 Dec): character/scene/image-prompt lock
  // script engine se, bolne wali lines Gemini behtar karta hai.
  // Key na ho ya Gemini fail ho to base script waisi ki waisi —
  // plan.brain mein sach likha hai, jhootha label nahi.
  plan.brain = 'mugtee-script-engine'
  const gem = isDoc ? null : await geminiScript({
    idea, mode, topic: plan.topic, angle: plan.angle,
    character: plan.character,
    baseLines: plan.scenes.map((s) => s.voiceLine),
    totalSec: plan.totalSec,
  }).catch(() => null)
  if (gem) {
    plan.hook = gem.hook
    plan.scenes = plan.scenes.map((s, i) => ({ ...s, voiceLine: gem.lines[i] }))
    if (gem.caption) plan.caption = gem.caption
    plan.brain = 'gemini'
  }
  return NextResponse.json({ plan })
}
export async function GET() { return NextResponse.json({ topics: TREND_TOPICS }) }
