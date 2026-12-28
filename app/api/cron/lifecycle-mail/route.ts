import { NextRequest, NextResponse } from 'next/server'
import { flushLifecycleMail } from '@/lib/mail/lifecycle-mail.server'

export const dynamic = 'force-dynamic'
export const maxDuration = 120

// GET /api/cron/lifecycle-mail — queue/deferred achievement mail bhejo,
// 7 din wale user pakdo. Vercel cron roz chalata hai (vercel.json).
// CRON_SECRET set ho to wahi chahiye, bina uske bahar wala nahi chala sakta.
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim()
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  const result = await flushLifecycleMail()
  return NextResponse.json({ ok: true, ...result })
}
