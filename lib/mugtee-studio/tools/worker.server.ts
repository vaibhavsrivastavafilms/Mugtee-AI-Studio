// Tool worker client — Piper / Faster-Whisper / Auto-Editor /
// HyperFrames render ek chhoti worker service par chalte hain (Python
// + Chrome Vercel function mein nahi aate). Env URL ho to bulaya jata
// hai; na ho to null, aur bulane wala fallback chalata hai.

const ENV: Record<string, string> = {
  piper: 'PIPER_WORKER_URL',
  'faster-whisper': 'FASTER_WHISPER_WORKER_URL',
  'auto-editor': 'AUTO_EDITOR_WORKER_URL',
  hyperframes: 'HYPERFRAMES_WORKER_URL',
  manim: 'MANIM_WORKER_URL', blender: 'BLENDER_WORKER_URL',
  comfyui: 'COMFYUI_WORKER_URL', moviepy: 'MOVIEPY_WORKER_URL',
  whisperx: 'WHISPERX_WORKER_URL', chatterbox: 'CHATTERBOX_WORKER_URL',
  losslesscut: 'LOSSLESSCUT_WORKER_URL',
}

export function workerUrl(tool: string): string | null {
  const key = ENV[tool]
  const url = (key ? process.env[key]?.trim() : '') || process.env.TOOL_WORKER_URL?.trim()
  return url && /^https:\/\//.test(url) ? url.replace(/\/$/, '') : null
}

export async function callToolWorker(
  tool: string, path: string, body: unknown, timeoutMs = 120_000,
): Promise<unknown | null> {
  const base = workerUrl(tool)
  if (!base) return null
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (process.env.TOOL_WORKER_TOKEN) headers.authorization = `Bearer ${process.env.TOOL_WORKER_TOKEN}`
  const res = await fetch(`${base}${path}`, {
    method: 'POST', headers, body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!res.ok) throw new Error(`${tool} worker HTTP ${res.status}`)
  return res.json()
}
