// Demo GIF serve karta hai — final full-body Mugtee GIF (28 Dec 2026)
import { MUGTEE_5_STEPS_GIF_BASE64 } from '@/lib/demo/mugtee-5-steps-gif'

export const runtime = 'nodejs'

export function GET() {
  const body = Buffer.from(MUGTEE_5_STEPS_GIF_BASE64, 'base64')
  return new Response(body, {
    headers: {
      'Content-Type': 'image/gif',
      'Content-Length': String(body.length),
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  })
}
