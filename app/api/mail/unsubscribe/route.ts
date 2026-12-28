import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServiceClient } from '@/lib/supabase/service'
import { verifyUnsubscribeToken } from '@/lib/mail/lifecycle-mail.server'

export const dynamic = 'force-dynamic'

// GET /api/mail/unsubscribe?u=<userId>&t=<token> — mail band karne ka raasta.
// Har achievement mail ke neeche ye link hota hai. Login nahi chahiye,
// token hi pehchan hai. Payment/zaroori mail isse band nahi hoti.
export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('u') || ''
  const token = req.nextUrl.searchParams.get('t') || ''
  const page = (msg: string) =>
    new NextResponse(
      `<!doctype html><html lang="en"><body style="background:#0b0b0d;color:#f5ead2;font-family:Arial,sans-serif;text-align:center;padding:60px 20px"><h1 style="color:#c9a227">MUGTEE</h1><p>${msg}</p><p><a href="https://mugtee.in" style="color:#c9a227">Visit mugtee.in</a></p></body></html>`,
      { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    )
  if (!verifyUnsubscribeToken(userId, token)) {
    return page('This link is not valid. To stop these emails, please contact us at mugteeaistudio@gmail.com.')
  }
  const db = createSupabaseServiceClient()
  if (!db) return page('We could not process your request right now. Please try again in a little while.')
  const { error } = await db.from('profiles').update({ email_opt_out: true }).eq('id', userId)
  if (error) return page('We could not process your request right now. Please try again in a little while.')
  return page('You have been unsubscribed. You will no longer receive achievement emails. Payment receipts and other essential emails will still be sent.')
}

// POST — mail app ka one-click unsubscribe (List-Unsubscribe-Post).
export async function POST(req: NextRequest) {
  return GET(req)
}
