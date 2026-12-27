// Mugtee tools registry — Vaibhav ke 6 tool: FFmpeg, HyperFrames,
// Remotion, GSAP, Piper, Faster-Whisper, Auto-Editor.
// Sach ye hai: FFmpeg/Remotion/GSAP/HyperFrames-composition Vercel par
// chalte hain. Piper/Faster-Whisper/Auto-Editor Python tool hain — ye
// ek alag worker service par chalte hain, Mugtee env URL se unhe bulata
// hai. Worker na ho to fallback chalega, jhootha label nahi lagega.

export type ToolId =
  | 'ffmpeg' | 'hyperframes' | 'remotion' | 'gsap'
  | 'piper' | 'faster-whisper' | 'auto-editor'

export interface ToolInfo {
  id: ToolId
  naam: string
  kaam: string
  runtime: 'vercel' | 'worker' | 'vercel+worker'
  licence: string
  envVar?: string
  fallback: string
}

export const TOOLS: ToolInfo[] = [
  { id: 'ffmpeg', naam: 'FFmpeg', kaam: 'Scene jodna, caption overlay, audio mix, silence pehchanna',
    runtime: 'vercel', licence: 'LGPL/GPL', fallback: '—' },
  { id: 'hyperframes', naam: 'HyperFrames', kaam: 'HTML composition se motion-graphics video (caption/overlay)',
    runtime: 'vercel+worker', licence: 'Apache-2.0', envVar: 'HYPERFRAMES_WORKER_URL',
    fallback: 'Composition HTML yahi banta hai; render worker na ho to Remotion/FFmpeg route' },
  { id: 'remotion', naam: 'Remotion', kaam: 'React composition render — reel, thumbnail, caption layer',
    runtime: 'vercel', licence: 'Remotion licence (chhoti team free)', fallback: '—' },
  { id: 'gsap', naam: 'GSAP', kaam: 'Caption/text animation timeline — shabd-shabd pop, slide, fade',
    runtime: 'vercel', licence: 'GSAP standard (free)', fallback: '—' },
  { id: 'piper', naam: 'Piper', kaam: 'Offline Hindi TTS awaaz (free voice route)',
    runtime: 'worker', licence: 'MIT', envVar: 'PIPER_WORKER_URL',
    fallback: 'VoiceStudio / free Hindi TTS' },
  { id: 'faster-whisper', naam: 'Faster-Whisper', kaam: 'Awaaz se shabd-shabd caption timing',
    runtime: 'worker', licence: 'MIT', envVar: 'FASTER_WHISPER_WORKER_URL',
    fallback: 'Script se caption timing (andaaz)' },
  { id: 'auto-editor', naam: 'Auto-Editor', kaam: 'Chuppi (silence) kaat kar video tight karna',
    runtime: 'worker', licence: 'Unlicense', envVar: 'AUTO_EDITOR_WORKER_URL',
    fallback: 'FFmpeg silencedetect + trim yahi server par' },
]

export function toolStatus(env: Record<string, string | undefined> = process.env) {
  return TOOLS.map(t => ({
    ...t,
    sthiti: t.runtime === 'vercel' ? 'chalu'
      : t.envVar && env[t.envVar] ? 'worker-juda'
      : t.id === 'hyperframes' ? 'composition-chalu-render-worker-baaki'
      : 'worker-baaki-fallback-chalu',
  }))
}

export function toolsSummary(env: Record<string, string | undefined> = process.env): string {
  const s = toolStatus(env)
  const chalu = s.filter(t => t.sthiti === 'chalu' || t.sthiti === 'worker-juda').length
  return `${chalu}/${s.length}-chalu`
}
