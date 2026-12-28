import { NextResponse } from 'next/server'
import { tryCreateSupabaseServerClient } from '@/lib/supabase/server'
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
// Director project persistence: login user ka project Supabase `projects`
// table mein save hota hai (refresh/second login par wapas mile).
// Guest par kuch save nahi — client localStorage rakhta hai, sach batate hain.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as any
  const title = String(body?.title || 'Mugtee video').slice(0, 120)
  const prompt = String(body?.prompt || '').slice(0, 2000)
  if (!prompt) return NextResponse.json({ ok: false, error: 'Idea khaali hai.' }, { status: 400 })
  const supabase = await tryCreateSupabaseServerClient()
  if (!supabase) return NextResponse.json({ ok: true, saved: false, reason: 'guest-local' })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ ok: true, saved: false, reason: 'guest-local' })
  const row: Record<string, unknown> = { title, prompt, platform: 'director', category: 'mugtee-director' }
  // Workspace bhi save ho (script/character/voice/storyboard/timeline/
  // export status) taaki project card asal workspace khole. Migration
  // 0083 se pehle column na ho to bina workspace ke save, sach ke saath.
  const workspace = body?.workspace && typeof body.workspace === 'object' ? body.workspace : null
  const withWs = workspace && JSON.stringify(workspace).length <= 3_000_000
    ? { ...row, workspace, status: String(workspace.status || 'draft').slice(0, 40), updated_at: new Date().toISOString() }
    : row
  // Wahi project dobara save ho to naya duplicate nahi — update hoga.
  const existingId = String(body?.projectId || '')
  if (existingId) {
    const { data: upd, error: updErr } = await supabase.from('projects')
      .update(withWs).eq('id', existingId).eq('user_id', user.id).select('id')
    if (!updErr && upd && upd.length) return NextResponse.json({ ok: true, saved: true, projectId: existingId })
    if (updErr && /workspace|status|updated_at|column/.test(updErr.message || '')) {
      const { data: upd2 } = await supabase.from('projects')
        .update(row).eq('id', existingId).eq('user_id', user.id).select('id')
      if (upd2 && upd2.length) return NextResponse.json({ ok: true, saved: true, projectId: existingId, reason: 'migration-pending' })
    }
  }
  let { data, error } = await supabase.from('projects').insert([{ ...withWs, user_id: user.id }]).select('id').single()
  if (error && /workspace|status|updated_at|column/.test(error.message || '')) {
    ;({ data, error } = await supabase.from('projects').insert([{ ...row, user_id: user.id }]).select('id').single())
  }
  if (error && /user_id/.test(error.message || '')) {
    // Purana schema bina user_id ke — migration 0080 ke baad owner judega.
    ;({ data, error } = await supabase.from('projects').insert([row]).select('id').single())
  }
  if (error) return NextResponse.json({ ok: false, saved: false, error: 'Project save nahi hua, browser mein rakha hai.' }, { status: 200 })
  return NextResponse.json({ ok: true, saved: true, projectId: data?.id })
}
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get('id')
  const supabase = await tryCreateSupabaseServerClient()
  if (!supabase) return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  // Owner filter pakka: doosre user ka project kabhi nahi. Migration 0080
  // se pehle user_id column na ho to khaali list (sabki list leak nahi).
  let q = supabase.from('projects').select('id,title,prompt,platform,category,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(10)
  if (id) q = supabase.from('projects').select('id,title,prompt,platform,category,created_at').eq('user_id', user.id).eq('id', id).limit(1)
  const { data, error } = await q
  if (error && /user_id/.test(error.message || '')) return NextResponse.json({ ok: true, projects: [], reason: 'migration-pending' })
  if (error) return NextResponse.json({ ok: false, error: 'Project load nahi hua.' }, { status: 500 })
  return NextResponse.json({ ok: true, projects: data })
}
