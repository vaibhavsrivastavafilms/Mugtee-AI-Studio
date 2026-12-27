import { NextResponse } from 'next/server'
import { toolStatus } from '@/lib/mugtee-studio/tools/registry'
import { hyperframesHtml } from '@/lib/mugtee-studio/tools/hyperframes'
import { cuesFromWords, toSrt, toVtt } from '@/lib/mugtee-studio/tools/captions'
import { keepRanges, ffmpegTrimFilter, autoEditorArgs } from '@/lib/mugtee-studio/tools/auto-editor'
import { piperWorkerRequest } from '@/lib/mugtee-studio/tools/piper'
import { gsapScript, wordsFromText } from '@/lib/mugtee-studio/tools/gsap-timeline'
import { manimChartScript, comfyuiWorkflow, moviepyEditScript, losslessTrimArgs,
  blenderSceneScript, threeSceneConfig, whisperxRequest, chatterboxRequest,
  fishSpeechGuard, audiocraftGuard } from '@/lib/mugtee-studio/tools/film13'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// 6 tool ki sthiti + Vercel par chalne wala hisaab (composition,
// caption cue, silence plan, GSAP timeline). Worker wale tool ka
// asal kaam worker par hota hai — yaha sirf plan/request banta hai.
export async function GET() {
  return NextResponse.json({ tools: toolStatus() })
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))
  const action = String(body.action || '')
  if (action === 'hyperframes-composition') {
    const scenes = Array.isArray(body.scenes) ? body.scenes.slice(0, 30) : []
    if (!scenes.length) return NextResponse.json({ error: 'scenes chahiye' }, { status: 400 })
    return NextResponse.json({ html: hyperframesHtml(scenes, {
      width: body.width, height: body.height, title: body.title }) })
  }
  if (action === 'caption-cues') {
    const words = Array.isArray(body.words) ? body.words : []
    const cues = cuesFromWords(words)
    return NextResponse.json({ cues, srt: toSrt(cues), vtt: toVtt(cues) })
  }
  if (action === 'silence-plan') {
    const keep = keepRanges(body.silences || [], Number(body.totalSec) || 0)
    return NextResponse.json({ keep, ffmpegFilter: ffmpegTrimFilter(keep),
      autoEditorArgs: autoEditorArgs('input.mp4', 'output.mp4') })
  }
  if (action === 'gsap-caption') {
    const words = wordsFromText(String(body.text || ''), 0, Number(body.durationSec) || 5)
    return NextResponse.json({ words, script: gsapScript(words) })
  }
  if (action === 'piper-request') {
    return NextResponse.json({ request: piperWorkerRequest(String(body.text || '')) })
  }
  if (action === 'manim-chart') {
    return NextResponse.json({ script: manimChartScript(String(body.title || 'Mugtee'),
      Array.isArray(body.bars) ? body.bars : [], body.vertical !== false) })
  }
  if (action === 'comfyui-workflow') {
    return NextResponse.json({ workflow: comfyuiWorkflow(String(body.prompt || ''),
      String(body.negative || ''), Number(body.seed) || 42) })
  }
  if (action === 'moviepy-edit') {
    return NextResponse.json({ script: moviepyEditScript(
      Array.isArray(body.scenes) ? body.scenes : [], String(body.voiceFile || 'voice.wav')) })
  }
  if (action === 'lossless-trim') {
    return NextResponse.json({ args: losslessTrimArgs('input.mp4', 'output.mp4',
      Number(body.startSec) || 0, Number(body.endSec) || 0) })
  }
  if (action === 'blender-scene') {
    return NextResponse.json({ script: blenderSceneScript(String(body.setName || 'Mugtee Set'),
      Array.isArray(body.props) ? body.props.map(String) : []) })
  }
  if (action === 'three-scene') {
    return NextResponse.json({ config: threeSceneConfig(String(body.theme || 'mugtee')) })
  }
  if (action === 'whisperx-request') {
    return NextResponse.json({ request: whisperxRequest(String(body.audioUrl || '')) })
  }
  if (action === 'chatterbox-request') {
    return NextResponse.json({ request: chatterboxRequest(String(body.text || '')) })
  }
  if (action === 'fish-speech') {
    return NextResponse.json(fishSpeechGuard('hosted'), { status: 403 })
  }
  if (action === 'audiocraft') {
    const g = audiocraftGuard(body.monetised !== false)
    return NextResponse.json(g, { status: g.allowed ? 200 : 403 })
  }
  return NextResponse.json({ error: 'action samajh nahi aaya' }, { status: 400 })
}
