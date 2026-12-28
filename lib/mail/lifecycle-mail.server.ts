import 'server-only'
import { createHmac, timingSafeEqual } from 'crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createSupabaseServiceClient } from '@/lib/supabase/service'

// Welcome + achievement mail system (Vaibhav, 28 Dec 2026).
// Mail language: professional English only (Vaibhav, 28 Dec 2026 21:01 IST).
// - Pehla login: welcome mail, poori how-to-use guide ke saath.
// - Achievement: pehli video, pehla paid pack, referral, 7 din.
// - Spam rok: email_events unique (user, event, dedupe) — ek achievement
//   ek hi baar; din mein 1 se zyada achievement mail nahi (baaki deferred,
//   cron bhejta hai); har mail mein band karne (unsubscribe) ka link.
// - Bhejna Resend se hota hai jab RESEND_API_KEY + MUGTEE_MAIL_FROM env
//   mein hon. Key na ho to mail queue mein surakshit rehti hai, jhootha
//   "bhej diya" kabhi nahi bola jata. Key Vaibhav khud Vercel mein dalega.

export type LifecycleEvent =
  | 'welcome'
  | 'first_video'
  | 'first_paid_pack'
  | 'referral'
  | 'seven_day'

const SITE = 'https://mugtee.in'

function mailSecret(): string {
  return (
    process.env.MUGTEE_MAIL_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    ''
  )
}

export function unsubscribeToken(userId: string): string {
  return createHmac('sha256', mailSecret()).update(`unsub:${userId}`).digest('hex').slice(0, 40)
}

export function verifyUnsubscribeToken(userId: string, token: string): boolean {
  if (!mailSecret() || !userId || !token) return false
  const expected = Buffer.from(unsubscribeToken(userId))
  const given = Buffer.from(token.slice(0, 40))
  return expected.length === given.length && timingSafeEqual(expected, given)
}

function unsubscribeUrl(userId: string): string {
  return `${SITE}/api/mail/unsubscribe?u=${encodeURIComponent(userId)}&t=${unsubscribeToken(userId)}`
}

type Template = { subject: string; lines: string[] }

function template(event: LifecycleEvent, name: string, meta: Record<string, string>): Template {
  const hi = name ? `Dear ${name},` : 'Hello,'
  const signOff = [
    'If you need any help, simply reply to this email or write to us at mugteeaistudio@gmail.com. Our customer service team will be happy to assist you.',
    'Warm regards,',
    'Team Mugtee',
    SITE,
  ]
  switch (event) {
    case 'welcome':
      return {
        subject: 'Welcome to Mugtee — One line. A complete film, ready.',
        lines: [
          hi,
          'Welcome to Mugtee. We are delighted to have you with us. Creating a video here takes just five simple steps:',
          'Step 1 — Write your idea: Type a single line, for example, "Geeta Gyan, Chapter 2, Verse 72 — 10 seconds". Your plan is created free of charge.',
          'Step 2 — Choose your video type: Select from 3D Pixar, 2D Cartoon, Realistic, Documentary and more. As soon as you choose the format (Vertical or Landscape), duration and quality, the exact credit cost is shown before your video is made.',
          'Step 3 — Review the storyboard: Every scene is shown to you first, free of charge. If anything needs changing, you can correct it at this stage, so your credits are never wasted. No video is generated until you approve the storyboard.',
          'Step 4 — Confirm the voice and credits: Choose your voice and lock your character. If you have a photo of your own character, upload it and the same character will appear in every scene. Your image is used only to create that video; it is never saved or shared.',
          'Step 5 — Receive your video: Generate, download and publish. If you are not happy with the result, the credit-return button below your video lets you remake it without losing your credits.',
          'Your first video is free. When you are ready for more, the Creator pack is Rs 499 for 400 credits — four videos in total — valid for 30 days, with no auto-renewal.',
          `Get started here: ${SITE}`,
          ...signOff,
        ],
      }
    case 'first_video':
      return {
        subject: 'Congratulations — your first Mugtee video is ready',
        lines: [
          hi,
          'Congratulations! Your first video on Mugtee has been created successfully. This is the most important step — from here, building your channel becomes much easier.',
          'For your next video, simply follow the same five steps: write your idea, choose the video type, approve the storyboard, confirm the voice and credits, and download.',
          'Publishing one Short every day helps a channel grow steadily. You can also share your referral code with friends — both of you will receive extra credits.',
          `Create your next video: ${SITE}`,
          ...signOff,
        ],
      }
    case 'first_paid_pack':
      return {
        subject: `Thank you — your ${meta.plan || 'Creator'} pack is now active`,
        lines: [
          hi,
          `Thank you for choosing Mugtee. Your ${meta.plan || 'Creator'} pack is now active${meta.credits ? ` and ${meta.credits} credits have been added to your account` : ''}. The pack is valid for 30 days and does not auto-renew, so no further payment will be taken automatically.`,
          'Your credit cost is always shown before a video is generated, and the storyboard is approved by you first, so your credits are never wasted.',
          'If a video does not turn out as expected, please use the credit-return button below the video to remake it.',
          `Create your video: ${SITE}`,
          ...signOff,
        ],
      }
    case 'referral':
      return {
        subject: 'Congratulations — your friend has joined Mugtee through your referral',
        lines: [
          hi,
          'Great news! A friend has joined Mugtee using your referral code, and the extra credits have been added to your account.',
          'You may continue sharing your code with friends. Referral credits can be earned for up to five referrals per week.',
          `View your referral code: ${SITE}/plans`,
          ...signOff,
        ],
      }
    case 'seven_day':
      return {
        subject: 'Seven days with Mugtee — your weekly free credits are ready',
        lines: [
          hi,
          'You have completed seven days with Mugtee. Thank you for creating with us.',
          'Your weekly free credit quota is ready, so you can create your next video at no cost. Continued use also earns bonus credits, which can be used for animation videos as well.',
          `Create your next video: ${SITE}`,
          ...signOff,
        ],
      }
  }
}

function renderHtml(t: Template, unsub: string): string {
  const body = t.lines
    .map(l => `<p style="margin:0 0 14px;font-size:16px;line-height:1.6;color:#f5ead2">${l}</p>`)
    .join('')
  return `<div style="background:#0b0b0d;padding:32px 20px;font-family:Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;background:#141417;border:1px solid #c9a227;border-radius:16px;padding:28px">
<p style="margin:0 0 18px;font-size:22px;font-weight:bold;color:#c9a227">MUGTEE</p>
${body}
<p style="margin:22px 0 0;font-size:12px;color:#9a8f74">You are receiving this email from mugtee.in. To stop receiving emails like this, <a href="${unsub}" style="color:#c9a227">click here to unsubscribe</a>. Payment receipts and other essential emails will still be sent.</p>
</div></div>`
}

async function userEmail(db: SupabaseClient, userId: string): Promise<{ email: string; name: string } | null> {
  const { data } = await db.auth.admin.getUserById(userId)
  const user = data?.user
  if (!user?.email) return null
  const email = user.email
  const name = String(
    user.user_metadata?.full_name || user.user_metadata?.name || ''
  ).split(' ')[0]
  return { email, name }
}

async function deliver(
  db: SupabaseClient,
  rowId: string,
  userId: string,
  to: string,
  t: Template
): Promise<'sent' | 'queued_no_provider' | 'failed'> {
  const key = process.env.RESEND_API_KEY?.trim()
  const from = process.env.MUGTEE_MAIL_FROM?.trim()
  if (!key || !from) {
    await db.from('email_events').update({ status: 'queued_no_provider' }).eq('id', rowId)
    return 'queued_no_provider'
  }
  const unsub = unsubscribeUrl(userId)
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [to],
        subject: t.subject,
        html: renderHtml(t, unsub),
        text: [...t.lines, '', `To unsubscribe from emails like this: ${unsub}`].join('\n'),
        headers: { 'List-Unsubscribe': `<${unsub}>` },
      }),
    })
    if (!res.ok) throw new Error(`resend_${res.status}`)
    await db
      .from('email_events')
      .update({ status: 'sent', sent_at: new Date().toISOString() })
      .eq('id', rowId)
    return 'sent'
  } catch {
    await db.from('email_events').update({ status: 'failed' }).eq('id', rowId)
    return 'failed'
  }
}

/**
 * Ek achievement par ek mail. Fail ho to asal kaam (login/video/payment)
 * kabhi nahi rukta — isliye ye function throw nahi karta.
 */
export async function sendLifecycleMail(input: {
  userId: string
  event: LifecycleEvent
  dedupeKey?: string
  meta?: Record<string, string>
}): Promise<{ status: string }> {
  try {
    const db = createSupabaseServiceClient()
    if (!db || !input.userId) return { status: 'skipped_no_service' }

    // Band karne ka raasta: opt-out user ko achievement mail nahi.
    // Welcome aur paid pack zaroori mail hai, woh jaati hai.
    if (input.event !== 'welcome' && input.event !== 'first_paid_pack') {
      const { data: profile } = await db
        .from('profiles')
        .select('email_opt_out')
        .eq('id', input.userId)
        .maybeSingle()
      if (profile?.email_opt_out) return { status: 'skipped_opt_out' }
    }

    const dedupe = input.dedupeKey || 'once'
    const { data: row, error } = await db
      .from('email_events')
      .insert({
        user_id: input.userId,
        event_type: input.event,
        dedupe_key: dedupe,
        status: 'pending',
        meta: input.meta || {},
      })
      .select('id')
      .single()
    if (error) {
      // Unique takraav = ye mail pehle ja chuki hai, dobara nahi.
      return { status: /duplicate|unique/i.test(error.message) ? 'already_sent' : 'skipped_db' }
    }

    // Spam rok: din mein 1 achievement mail. Welcome/paid isse bahar hai.
    if (input.event !== 'welcome' && input.event !== 'first_paid_pack') {
      const since = new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString()
      const { count } = await db
        .from('email_events')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', input.userId)
        .eq('status', 'sent')
        .gte('sent_at', since)
      if ((count ?? 0) >= 1) {
        await db.from('email_events').update({ status: 'deferred' }).eq('id', row.id)
        return { status: 'deferred_daily_limit' }
      }
    }

    const who = await userEmail(db, input.userId)
    if (!who) {
      await db.from('email_events').update({ status: 'failed' }).eq('id', row.id)
      return { status: 'failed_no_email' }
    }
    const status = await deliver(db, row.id, input.userId, who.email, template(input.event, who.name, input.meta || {}))
    return { status }
  } catch {
    return { status: 'skipped_error' }
  }
}

/** Cron: queue/deferred mail bhejo + 7 din wale user pakdo. */
export async function flushLifecycleMail(limit = 50): Promise<{ tried: number; sent: number }> {
  const db = createSupabaseServiceClient()
  if (!db) return { tried: 0, sent: 0 }

  // 7 din: profile bane 7 din ho gaye aur mail nahi gayi (dedupe rokta hai).
  try {
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
    const { data: old } = await db
      .from('profiles')
      .select('id')
      .lte('created_at', cutoff)
      .limit(100)
    for (const p of old || []) {
      await sendLifecycleMail({ userId: p.id, event: 'seven_day' })
    }
  } catch {
    // created_at column na ho to 7-din scan chhod do, queue phir bhi chalegi.
  }

  const { data: rows } = await db
    .from('email_events')
    .select('id, user_id, event_type, meta, status, created_at')
    .in('status', ['queued_no_provider', 'deferred', 'failed'])
    .order('created_at', { ascending: true })
    .limit(limit)
  let sent = 0
  for (const row of rows || []) {
    // Deferred mail 20 ghante se pehle nahi (din ki seema).
    if (row.status === 'deferred' && Date.now() - new Date(row.created_at).getTime() < 20 * 3600 * 1000) continue
    const who = await userEmail(db, row.user_id)
    if (!who) continue
    const status = await deliver(
      db,
      row.id,
      row.user_id,
      who.email,
      template(row.event_type as LifecycleEvent, who.name, (row.meta || {}) as Record<string, string>)
    )
    if (status === 'sent') sent++
  }
  return { tried: rows?.length || 0, sent }
}
