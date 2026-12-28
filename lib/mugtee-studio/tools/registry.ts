// Mugtee tools registry — Vaibhav ke 6 tool: FFmpeg, HyperFrames,
// Remotion, GSAP, Piper, Faster-Whisper, Auto-Editor.
// Sach ye hai: FFmpeg/Remotion/GSAP/HyperFrames-composition Vercel par
// chalte hain. Piper/Faster-Whisper/Auto-Editor Python tool hain — ye
// ek alag worker service par chalte hain, Mugtee env URL se unhe bulata
// hai. Worker na ho to fallback chalega, jhootha label nahi lagega.

export type ToolId =
  | 'ffmpeg' | 'hyperframes' | 'remotion' | 'gsap'
  | 'piper' | 'faster-whisper' | 'auto-editor'
  // horror-film 13 tool (Wan/HyperFrames/FFmpeg upar wale hi hain)
  | 'wan' | 'manim' | 'blender-mcp' | 'threejs' | 'comfyui'
  | 'moviepy' | 'losslesscut' | 'whisperx' | 'fish-speech'
  | 'chatterbox' | 'audiocraft'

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
  { id: 'wan', naam: 'Wan 2.2', kaam: 'Asal motion animation (HF Spaces free quota)',
    runtime: 'worker', licence: 'Apache-2.0', envVar: 'HF_TOKEN',
    fallback: 'Quota khatm to storyboard-motion + credit farak wapas' },
  { id: 'manim', naam: 'Manim', kaam: 'Chart/number animation explainer ke liye',
    runtime: 'worker', licence: 'MIT', envVar: 'MANIM_WORKER_URL',
    fallback: 'Script yahi banta hai; render worker baaki, tab tak HyperFrames chart' },
  { id: 'blender-mcp', naam: 'Blender MCP', kaam: '3D set/props banana',
    runtime: 'worker', licence: 'GPL-3.0', envVar: 'BLENDER_WORKER_URL',
    fallback: 'Scene script yahi banta hai; render worker/PC baaki' },
  { id: 'threejs', naam: 'Three.js', kaam: 'Browser mein 3D preview',
    runtime: 'vercel', licence: 'MIT', fallback: '—' },
  { id: 'comfyui', naam: 'ComfyUI', kaam: 'Character-lock image workflow (GPU)',
    runtime: 'worker', licence: 'GPL-3.0 (weights alag)', envVar: 'COMFYUI_WORKER_URL',
    fallback: 'Workflow JSON yahi banta hai; GPU worker baaki, tab tak Pollinations/FLUX' },
  { id: 'moviepy', naam: 'MoviePy', kaam: 'Python video join/caption/audio edit',
    runtime: 'worker', licence: 'MIT', envVar: 'MOVIEPY_WORKER_URL',
    fallback: 'Edit script yahi banta hai; asal join FFmpeg yahi server par' },
  { id: 'losslesscut', naam: 'LosslessCut', kaam: 'Bina re-encode trim (highlight)',
    runtime: 'vercel', licence: 'GPL-2.0', fallback: 'FFmpeg stream-copy yahi server par wahi kaam' },
  { id: 'whisperx', naam: 'WhisperX', kaam: 'Word timestamp + speaker pehchan caption',
    runtime: 'worker', licence: 'BSD-2-Clause', envVar: 'WHISPERX_WORKER_URL',
    fallback: 'Faster-Whisper / script timing' },
  { id: 'fish-speech', naam: 'Fish Speech', kaam: 'Voice clone TTS — LICENCE BAND',
    runtime: 'worker', licence: 'Fish Audio Community (hosted band)',
    fallback: 'Band hai: hosted service licence nahi. VoiceStudio/Piper/Chatterbox' },
  { id: 'chatterbox', naam: 'Chatterbox', kaam: 'Expressive free TTS (Hindi test baaki)',
    runtime: 'worker', licence: 'MIT', envVar: 'CHATTERBOX_WORKER_URL',
    fallback: 'VoiceStudio / Piper / free Hindi TTS' },
  { id: 'audiocraft', naam: 'AudioCraft MusicGen', kaam: 'Music mood reference — PAID BAND',
    runtime: 'worker', licence: 'Weights CC-BY-NC (non-commercial)',
    fallback: 'Paid/monetised mein band. Music: Suno/procedural bed' },
]

export function toolStatus(env: Record<string, string | undefined> = process.env) {
  return TOOLS.map(t => ({
    ...t,
    sthiti: t.id === 'fish-speech' || t.id === 'audiocraft' ? 'licence-band'
      : t.runtime === 'vercel' ? 'chalu'
      : t.envVar && (env[t.envVar] || (env.TOOL_WORKER_URL && ['hyperframes','piper','faster-whisper','auto-editor','manim','blender-mcp','moviepy'].includes(t.id))) ? 'worker-juda'
      : t.id === 'hyperframes' ? 'composition-chalu-render-worker-baaki'
      : 'worker-baaki-fallback-chalu',
  }))
}

export function toolsSummary(env: Record<string, string | undefined> = process.env): string {
  const s = toolStatus(env)
  const chalu = s.filter(t => t.sthiti === 'chalu' || t.sthiti === 'worker-juda').length
  return `${chalu}/${s.length}-chalu`
}
