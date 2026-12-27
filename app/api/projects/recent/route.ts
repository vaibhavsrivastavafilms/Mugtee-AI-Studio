import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  const { data, error } = await supabase
    .from('projects')
    .select('id,title,prompt,platform,category,created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(10)

  if (error && /user_id/.test(error.message || '')) {
    return NextResponse.json({ success: true, projects: [], reason: 'migration-pending' })
  }
  if (error) {
    return NextResponse.json({ success: false, error: 'Project load nahi hua.' }, { status: 500 })
  }

  return NextResponse.json({
    success: true,
    projects: data,
  })
}
