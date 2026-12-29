import { NextResponse } from 'next/server'
import { tryCreateSupabaseServerClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Projects panel (Vaibhav, 28 Dec 2026 21:56 IST): user apne project
// dekhe, khole, download kare, apna project delete kare, credit haal dekhe.
// Owner filter har jagah pakka — doosre user ka project kabhi nahi dikhega,
// kabhi delete nahi hoga. Guest par khaali panel + login ka rasta.

const NO_STORE = { 'Cache-Control': 'private, no-cache, no-store, must-revalidate, max-age=0' }

export async function GET() {
  const supabase = await tryCreateSupabaseServerClient()
  if (!supabase) return NextResponse.json({ ok: true, loggedIn: false, projects: [] }, { headers: NO_STORE })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ ok: true, loggedIn: false, projects: [] }, { headers: NO_STORE })

  let { data, error } = await supabase
    .from('projects')
    .select('id,title,prompt,platform,category,created_at,workspace,status,updated_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50)
  if (error && /workspace|status|updated_at|column/.test(error.message || '')) {
    // Migration 0083 se pehle — bina workspace ke list, card phir bhi
    // workspace kholega (browser save se).
    ;({ data, error } = await supabase
      .from('projects')
      .select('id,title,prompt,platform,category,created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50) as any)
  }
  if (error && /user_id/.test(error.message || '')) {
    return NextResponse.json({ ok: true, loggedIn: true, projects: [], reason: 'migration-pending' }, { headers: NO_STORE })
  }
  if (error) return NextResponse.json({ ok: false, error: 'Project load nahi hue.' }, { status: 500 })

  // Plan haal — credit balance browser mein rehta hai (Director wahi use
  // karta hai), panel dono saaf dikhata hai, jhootha server balance nahi.
  const { data: sub } = await supabase
    .from('subscriptions')
    .select('plan,status,current_period_end,ends_at')
    .eq('user_id', user.id)
    .maybeSingle()

  return NextResponse.json({
    ok: true,
    loggedIn: true,
    email: user.email ?? null,
    projects: data ?? [],
    plan: sub && sub.status === 'active' ? sub.plan : 'free',
    planStatus: sub?.status ?? 'none',
    planEndsAt: sub?.ends_at ?? sub?.current_period_end ?? null,
  }, { headers: NO_STORE })
}

export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get('id')
  if (!id) return NextResponse.json({ ok: false, error: 'Project id nahi mila.' }, { status: 400 })
  const supabase = await tryCreateSupabaseServerClient()
  if (!supabase) return NextResponse.json({ ok: false, error: 'Login karo pehle.' }, { status: 401 })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ ok: false, error: 'Login karo pehle.' }, { status: 401 })

  // Sirf apna project delete hoga — id + user_id dono milne par hi.
  const { data, error } = await supabase
    .from('projects')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)
    .select('id')
  if (error) return NextResponse.json({ ok: false, error: 'Delete nahi hua.' }, { status: 500 })
  if (!data || data.length === 0) {
    return NextResponse.json({ ok: false, error: 'Ye project aapka nahi mila.' }, { status: 404 })
  }
  return NextResponse.json({ ok: true, deleted: id })
}
