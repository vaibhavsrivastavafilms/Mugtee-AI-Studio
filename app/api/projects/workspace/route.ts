import { NextResponse } from 'next/server'
import { tryCreateSupabaseServerClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Project workspace (Vaibhav, 28 Dec 2026 23:22 IST): projects
// decorative nahi — har card asal editing workspace kholta hai:
// script (plan scenes), characters, voice, visuals (storyboard),
// timeline aur export status. Workspace projects.workspace jsonb
// mein save hota hai (migration 0083). Column na ho to sach batate
// hain — client browser mein save rakhta hai, jhootha server-save
// daava nahi. Owner filter har jagah pakka.

const missingColumn = (e: { message?: string } | null) =>
  !!e && /workspace|status|updated_at|column/.test(e.message || '')

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get('id')
  if (!id) return NextResponse.json({ ok: false, error: 'Project id nahi mila.' }, { status: 400 })
  const supabase = await tryCreateSupabaseServerClient()
  if (!supabase) return NextResponse.json({ ok: false, loggedIn: false, error: 'Login karo pehle.' }, { status: 401 })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ ok: false, loggedIn: false, error: 'Login karo pehle.' }, { status: 401 })

  let { data, error } = await supabase
    .from('projects')
    .select('id,title,prompt,platform,category,created_at,workspace,status,updated_at')
    .eq('id', id).eq('user_id', user.id).maybeSingle()
  if (error && missingColumn(error)) {
    ;({ data, error } = await supabase
      .from('projects')
      .select('id,title,prompt,platform,category,created_at')
      .eq('id', id).eq('user_id', user.id).maybeSingle() as any)
    if (!error && data) return NextResponse.json({ ok: true, project: data, workspace: null, reason: 'migration-pending' })
  }
  if (error) return NextResponse.json({ ok: false, error: 'Project load nahi hua.' }, { status: 500 })
  if (!data) return NextResponse.json({ ok: false, error: 'Ye project aapka nahi mila.' }, { status: 404 })
  return NextResponse.json({ ok: true, project: data, workspace: (data as any).workspace ?? null })
}

export async function PUT(req: Request) {
  const body = await req.json().catch(() => null) as any
  const id = String(body?.id || '')
  const workspace = body?.workspace
  if (!id || !workspace || typeof workspace !== 'object') {
    return NextResponse.json({ ok: false, error: 'Project id ya workspace nahi mila.' }, { status: 400 })
  }
  // Workspace bada ho sakta hai (storyboard image) — 3MB se upar
  // server par nahi, browser mein rahega. Sach batate hain.
  const size = JSON.stringify(workspace).length
  if (size > 3_000_000) {
    return NextResponse.json({ ok: true, saved: false, reason: 'too-big-browser-only' })
  }
  const supabase = await tryCreateSupabaseServerClient()
  if (!supabase) return NextResponse.json({ ok: true, saved: false, reason: 'guest-local' })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ ok: true, saved: false, reason: 'guest-local' })

  const patch: Record<string, unknown> = {
    workspace,
    status: String(workspace.status || 'draft').slice(0, 40),
    updated_at: new Date().toISOString(),
  }
  if (body.title) patch.title = String(body.title).slice(0, 120)
  if (body.prompt) patch.prompt = String(body.prompt).slice(0, 2000)

  const { data, error } = await supabase
    .from('projects').update(patch).eq('id', id).eq('user_id', user.id).select('id')
  if (error && missingColumn(error)) {
    return NextResponse.json({ ok: true, saved: false, reason: 'migration-pending' })
  }
  if (error) return NextResponse.json({ ok: false, saved: false, error: 'Workspace save nahi hua, browser mein rakha hai.' }, { status: 200 })
  if (!data || data.length === 0) {
    return NextResponse.json({ ok: false, saved: false, error: 'Ye project aapka nahi mila.' }, { status: 404 })
  }
  return NextResponse.json({ ok: true, saved: true, projectId: id })
}
