import 'server-only'

// Free Hindi voice fallback — koi key nahi, koi paisa nahi.
// Wajah: VoiceStudio/Kokoro env URL live par lage hi nahi the, isliye
// har video silent (caption-only) ban raha tha. Ye route tab chalta hai
// jab woh dono na milein. Hinglish line pehle Devanagari mein badalti
// hai (Google Input Tools), phir Google Hindi TTS awaaz banata hai.
// Note: ye unofficial free endpoint hai, rate-limit ho sakta hai;
// VoiceStudio (free plan) / Kokoro env lagte hi woh pehle chalenge.

async function fetchT(url: string, timeoutMs: number): Promise<Response> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    return await fetch(url, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MugteeStudio/1.0)' },
    })
  } finally {
    clearTimeout(t)
  }
}

async function toDevanagari(text: string): Promise<string> {
  // Pehle se Devanagari hai to waisa hi rakho.
  if (/[\u0900-\u097f]/.test(text)) return text
  try {
    const url = 'https://inputtools.google.com/request?text=' +
      encodeURIComponent(text) + '&itc=hi-t-i0-und&num=1&cp=0&cs=1&ie=utf-8&oe=utf-8'
    const r = await fetchT(url, 15000)
    if (!r.ok) return text
    const j = await r.json() as any
    const out = j?.[1]?.[0]?.[1]?.[0]
    return typeof out === 'string' && out.trim() ? out : text
  } catch {
    return text
  }
}

function chunks(text: string, max = 170): string[] {
  const parts: string[] = []
  let cur = ''
  for (const word of text.split(/\s+/)) {
    if ((cur + ' ' + word).trim().length > max && cur) { parts.push(cur.trim()); cur = word }
    else cur = cur + ' ' + word
  }
  if (cur.trim()) parts.push(cur.trim())
  return parts.length ? parts : [text]
}

export async function synthesizeHindiTts(text: string): Promise<Buffer | null> {
  const clean = text.trim().slice(0, 600)
  if (!clean) return null
  try {
    const hindi = await toDevanagari(clean)
    const bufs: Buffer[] = []
    for (const part of chunks(hindi)) {
      const url = 'https://translate.google.com/translate_tts?ie=UTF-8&tl=hi&client=tw-ob&q=' +
        encodeURIComponent(part)
      const r = await fetchT(url, 30000)
      if (!r.ok) return null
      const buf = Buffer.from(await r.arrayBuffer())
      // MP3 magic: ID3 ya frame sync 0xFFEx
      const isMp3 = buf.length > 1000 &&
        (buf.subarray(0, 3).toString() === 'ID3' || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0))
      if (!isMp3) return null
      bufs.push(buf)
    }
    return bufs.length ? Buffer.concat(bufs) : null
  } catch {
    return null
  }
}
