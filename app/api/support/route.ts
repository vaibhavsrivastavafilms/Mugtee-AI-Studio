import { NextResponse, type NextRequest } from 'next/server'
import { isAdminUser } from '@/lib/admin/is-admin'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { createSupabaseServiceClient } from '@/lib/supabase/service'
import { supportAgentReply } from '@/lib/support/agent'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Guest abuse rokne ke liye halki seema (per server instance).
const buckets = new Map<string, number[]>()
function rateOk(key: string, limit: number): boolean {
  const now = Date.now()
  const hits = (buckets.get(key) || []).filter((t) => now - t < 3600_000)
  if (hits.length >= limit) { buckets.set(key, hits); return false }
  hits.push(now); buckets.set(key, hits)
  if (buckets.size > 5000) buckets.clear()
  return true
}

/** Customer service agent: sawal ka jawab + complaint ticket. */
export async function POST(req: NextRequest) {
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }))
  const ip = (req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim()
  if (!rateOk(user ? `u:${user.id}` : `ip:${ip}`, user ? 60 : 20)) {
    return NextResponse.json(
      { error: 'Thodi der ruko, bahut sawaal ho gaye. Ek ghante mein phir try karo.' },
      { status: 429 },
    )
  }

  const body = (await req.json().catch(() => null)) as { message?: unknown; email?: unknown; lang?: unknown } | null
  const message = typeof body?.message === 'string' ? body.message.trim().slice(0, 2000) : ''
  if (!message) return NextResponse.json({ error: 'message_required' }, { status: 400 })
  const email =
    user?.email ||
    (typeof body?.email === 'string' && body.email.includes('@')
      ? body.email.trim().slice(0, 200)
      : null)

  const answer = supportAgentReply(message, body?.lang === 'en' ? 'en' : 'hi')
  const status = answer.needsHuman ? 'escalated' : answer.isComplaint ? 'open' : 'answered'

  // Ticket save karo. Table abhi na bani ho (migration baaki) to jawab
  // phir bhi do, bas ticketSaved saaf batao — jhootha vaada nahi.
  let ticketId: string | null = null
  const db = createSupabaseServiceClient()
  if (db) {
    const { data, error } = await db
      .from('support_tickets')
      .insert({
        user_id: user?.id ?? null,
        email,
        category: answer.category,
        message,
        agent_reply: answer.reply,
        status,
      })
      .select('id')
      .single()
    if (!error && data) ticketId = data.id as string
  }

  return NextResponse.json({
    ok: true,
    reply: answer.reply,
    category: answer.category,
    status,
    needsHuman: answer.needsHuman,
    ticketId,
    ticketSaved: Boolean(ticketId),
  })
}

/** Dashboard ke liye ticket list — sirf admin. */
export async function GET(req: NextRequest) {
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  if (!isAdminUser(user)) return NextResponse.json({ error: 'forbidden' }, { status: 403 })

  const db = createSupabaseServiceClient()
  if (!db) return NextResponse.json({ ok: false, error: 'service_key_required' }, { status: 503 })

  const status = req.nextUrl.searchParams.get('status')
  let query = db
    .from('support_tickets')
    .select('id,user_id,email,category,message,agent_reply,admin_reply,status,created_at,updated_at')
    .order('created_at', { ascending: false })
    .limit(200)
  if (status && ['open', 'answered', 'escalated', 'closed'].includes(status)) {
    query = query.eq('status', status)
  }
  const { data, error } = await query
  if (error) {
    return NextResponse.json(
      { ok: false, error: 'tickets_table_missing', detail: 'Migration 0081 Supabase mein chalana baaki hai.' },
      { status: 503 },
    )
  }
  const tickets = data ?? []
  const counts = { open: 0, answered: 0, escalated: 0, closed: 0 }
  for (const t of tickets) {
    if (t.status in counts) counts[t.status as keyof typeof counts] += 1
  }
  return NextResponse.json({ ok: true, tickets, counts })
}

/** Dashboard se haal badlo / admin jawab jodo — sirf admin.
 *  Paisa refund yahan se bhi nahi hota; woh Vaibhav Razorpay par khud karega. */
export async function PATCH(req: NextRequest) {
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  if (!isAdminUser(user)) return NextResponse.json({ error: 'forbidden' }, { status: 403 })

  const body = (await req.json().catch(() => null)) as
    | { id?: unknown; status?: unknown; adminReply?: unknown }
    | null
  const id = typeof body?.id === 'string' ? body.id : ''
  if (!id) return NextResponse.json({ error: 'id_required' }, { status: 400 })

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (typeof body?.status === 'string' && ['open', 'answered', 'escalated', 'closed'].includes(body.status)) {
    patch.status = body.status
  }
  if (typeof body?.adminReply === 'string' && body.adminReply.trim()) {
    patch.admin_reply = body.adminReply.trim().slice(0, 2000)
    if (!patch.status) patch.status = 'answered'
  }
  if (Object.keys(patch).length === 1) {
    return NextResponse.json({ error: 'nothing_to_update' }, { status: 400 })
  }

  const db = createSupabaseServiceClient()
  if (!db) return NextResponse.json({ ok: false, error: 'service_key_required' }, { status: 503 })
  const { error } = await db.from('support_tickets').update(patch).eq('id', id)
  if (error) return NextResponse.json({ ok: false, error: 'update_failed' }, { status: 500 })
  return NextResponse.json({ ok: true })
}
