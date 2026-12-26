import { NextResponse } from 'next/server'
// Roz ka ping: free Supabase pause na ho isliye halki query.
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return NextResponse.json({ ok: true, supabase: 'env nahi laga' })
  try {
    const r = await fetch(`${url}/auth/v1/health`, { headers: { apikey: key }, cache: 'no-store' })
    return NextResponse.json({ ok: r.ok, supabase: r.status })
  } catch { return NextResponse.json({ ok: false, supabase: 'jawab nahi aaya' }, { status: 502 }) }
}
