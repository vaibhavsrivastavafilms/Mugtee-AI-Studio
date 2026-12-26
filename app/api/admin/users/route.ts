import { NextResponse } from 'next/server'
import { tryCreateSupabaseServerClient } from '@/lib/supabase/server'
import { isAdminUser } from '@/lib/admin/is-admin'
// Admin user database. Password kabhi nahi aata, kabhi nahi dikhta.
// Sirf admin email (ADMIN_EMAILS env, default Vaibhav) ko data milta hai.
const DEFAULT_ADMINS = 'vaibhavsrivastava1311@gmail.com,mugteeaistudio@gmail.com'
export async function GET() {
  if (!process.env.ADMIN_EMAILS) process.env.ADMIN_EMAILS = DEFAULT_ADMINS
  const supabase = await tryCreateSupabaseServerClient()
  const user = supabase ? (await supabase.auth.getUser()).data.user : null
  if (!isAdminUser(user)) return NextResponse.json({ error: 'Ye page sirf admin ke liye hai. Admin email se login karo.' }, { status: 403 })
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !service) return NextResponse.json({ error: 'SUPABASE_SERVICE_ROLE_KEY env mein nahi lagi hai. Vercel mein lagao, phir user list aayegi.' }, { status: 501 })
  const headers = { apikey: service, Authorization: `Bearer ${service}` }
  const [authRes, profRes, prodRes] = await Promise.all([
    fetch(`${url}/auth/v1/admin/users?per_page=1000`, { headers, cache: 'no-store' }),
    fetch(`${url}/rest/v1/profiles?select=id,plan_type,created_at`, { headers, cache: 'no-store' }),
    fetch(`${url}/rest/v1/v7_productions?select=user_id`, { headers, cache: 'no-store' }),
  ])
  if (!authRes.ok) return NextResponse.json({ error: 'User list nahi aayi. Service key check karo.' }, { status: 502 })
  const auth = await authRes.json()
  const profiles = profRes.ok ? await profRes.json() : []
  const prods = prodRes.ok ? await prodRes.json() : []
  const planOf = new Map(profiles.map((p: any) => [p.id, p.plan_type]))
  const videoOf = new Map<string, number>()
  for (const p of prods) videoOf.set(p.user_id, (videoOf.get(p.user_id) || 0) + 1)
  const today = new Date().toDateString()
  const users = (auth.users || []).map((u: any) => ({
    id: u.id, email: u.email || '', name: u.user_metadata?.full_name || u.user_metadata?.name || '',
    provider: u.app_metadata?.provider || 'email',
    createdAt: u.created_at, lastLogin: u.last_sign_in_at || null,
    plan: planOf.get(u.id) || 'FREE', credits: null, videos: videoOf.get(u.id) || 0,
  }))
  return NextResponse.json({
    total: users.length,
    newToday: users.filter((u: any) => new Date(u.createdAt).toDateString() === today).length,
    google: users.filter((u: any) => u.provider === 'google').length,
    email: users.filter((u: any) => u.provider !== 'google').length,
    users,
  })
}
