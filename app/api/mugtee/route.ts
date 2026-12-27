// Phase 15 — Mugtee AI assistant chat endpoint.
// Reuses the Emergent Universal LLM gateway (same pattern as /api/ai/generate).
// Single-turn completion per request — conversation history is sent from the client
// (kept in localStorage). No vector DB, no memory infra, no agent framework.

import { NextResponse, type NextRequest } from 'next/server'
import { MUGTEE_SYSTEM_PROMPT } from '@/lib/mugtee/personality'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import {
  mugteeLanguageSystemHint,
  resolveCreatorLanguage,
  type CreatorLanguageCode,
} from '@/lib/i18n/detect-creator-language'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const EMERGENT_LLM_KEY = process.env.EMERGENT_LLM_KEY
const EMERGENT_URL = 'https://integrations.emergentagent.com/llm/chat/completions'
const MODEL = 'gpt-4o-mini'
const MAX_HISTORY_TURNS = 10   // hard cap to keep tokens predictable

// In-memory rate limit (per server instance) — guest abuse rokne ke liye.
const rateBuckets = new Map<string, number[]>()
function guestRateOk(key: string, limit: number): boolean {
  const now = Date.now()
  const hits = (rateBuckets.get(key) || []).filter(t => now - t < 3600_000)
  if (hits.length >= limit) { rateBuckets.set(key, hits); return false }
  hits.push(now); rateBuckets.set(key, hits)
  if (rateBuckets.size > 5000) rateBuckets.clear()
  return true
}

interface ClientMessage { role: 'user' | 'assistant'; content: string }
interface MugteeRequest {
  messages?: ClientMessage[]
  route?: string
  detectedLanguage?: {
    languageCode?: CreatorLanguageCode
    isMixed?: boolean
  }
}

export async function POST(req: NextRequest) {
  if (!EMERGENT_LLM_KEY) {
    return NextResponse.json({ error: 'EMERGENT_LLM_KEY not configured' }, { status: 500 })
  }

  // Guest ke liye bhi khula (Gate 2 B3): homepage "bina login shuru
  // karo" bolta hai, chatbot par sign-in diwaar conversion maarti thi.
  // Abuse rokne ke liye IP rate-limit: guest 12/hour, signed-in 60/hour.
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }))
  const ip = (req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim()
  if (!guestRateOk(user ? `u:${user.id}` : `ip:${ip}`, user ? 60 : 12)) {
    return NextResponse.json(
      { error: 'Thodi der ruko, bahut sawaal ho gaye. Ek ghante mein phir try karo, ya login karke zyada baat karo.' },
      { status: 429 })
  }

  let body: MugteeRequest
  try { body = await req.json() } catch { return NextResponse.json({ error: 'invalid_json' }, { status: 400 }) }

  const history = Array.isArray(body.messages) ? body.messages : []
  if (history.length === 0) return NextResponse.json({ error: 'empty_messages' }, { status: 400 })

  // Validate, trim, cap
  const safe = history
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-MAX_HISTORY_TURNS)
    .map(m => ({ role: m.role, content: String(m.content).slice(0, 4000) }))

  if (safe[safe.length - 1]?.role !== 'user') {
    return NextResponse.json({ error: 'last_message_must_be_user' }, { status: 400 })
  }

  // Light route context so Mugtee can give location-aware tips.
  const routeHint = body.route ? `\n\n[The user is currently viewing: ${String(body.route).slice(0, 100)}]` : ''

  const lastUserText =
    [...safe].reverse().find((m) => m.role === 'user')?.content ?? ''
  const detected = resolveCreatorLanguage(lastUserText, body.detectedLanguage ?? null)
  const languageHint = mugteeLanguageSystemHint(detected)

  const payload = {
    model: MODEL,
    messages: [
      { role: 'system', content: MUGTEE_SYSTEM_PROMPT + routeHint + languageHint },
      ...safe,
    ],
    temperature: 0.7,
    max_tokens: 320,
  }

  try {
    const upstream = await fetch(EMERGENT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${EMERGENT_LLM_KEY}` },
      body: JSON.stringify(payload),
    })
    if (!upstream.ok) {
      const text = await upstream.text().catch(() => '')
      console.error('[mugtee] upstream', upstream.status, text.slice(0, 300))
      return NextResponse.json({ error: 'upstream_error', status: upstream.status }, { status: 502 })
    }
    const data: any = await upstream.json()
    const content: string = data?.choices?.[0]?.message?.content?.trim() || ''
    if (!content) return NextResponse.json({ error: 'empty_response' }, { status: 502 })
    return NextResponse.json({ content })
  } catch (e: any) {
    console.error('[mugtee]', e?.message || e)
    return NextResponse.json({ error: 'network_error' }, { status: 500 })
  }
}
