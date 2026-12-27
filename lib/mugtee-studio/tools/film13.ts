// Horror-film wale 13 tool (syntaix/neurobyte list, skill
// ai-film-studio-tools): Wan, HyperFrames, Manim, Blender MCP,
// Three.js, ComfyUI, FFmpeg, MoviePy, LosslessCut, WhisperX,
// Fish Speech, Chatterbox, AudioCraft.
// Wan/HyperFrames/FFmpeg pehle se pipeline mein hain. Baaki ke liye
// yaha plan/script/workflow banta hai, asal bhaari kaam worker par.
// Licence guard: Fish Speech hosted/paid service mein NAHI,
// AudioCraft weights non-commercial — paid/monetised mein NAHI.

export interface ChartBar { label: string; value: number }

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').slice(0, 120)

// Manim: chart/number animation ka Python scene (worker render karega)
export function manimChartScript(title: string, bars: ChartBar[], vertical = true): string {
  const clean = bars.slice(0, 8).filter(b => Number.isFinite(b.value))
  const labels = clean.map(b => `"${esc(b.label)}"`).join(', ')
  const values = clean.map(b => Math.max(0, b.value)).join(', ')
  return [
    'from manim import *',
    '',
    'class MugteeChart(Scene):',
    '    def construct(self):',
    `        self.camera.background_color = "#0a0a0a"`,
    `        title = Text("${esc(title)}", color="#d4af37").scale(0.7).to_edge(UP)`,
    `        chart = BarChart(values=[${values}], bar_names=[${labels}],`,
    '                         y_range=[0, max([1, ' + (values || '1') + ']) * 1.2, 1],',
    '                         bar_colors=["#d4af37"])',
    '        self.play(Write(title))',
    '        self.play(Create(chart), run_time=2)',
    '        self.wait(1)',
    `# render: manim render -qm ${vertical ? '--resolution 720,1280' : '--resolution 1280,720'} scene.py MugteeChart`,
  ].join('\n')
}

// ComfyUI: character-lock image workflow (API format). Worker/GPU
// par chalega; model weights ki licence alag se check karni hai.
export function comfyuiWorkflow(prompt: string, negative = '', seed = 42) {
  return {
    '3': { class_type: 'KSampler', inputs: { seed, steps: 24, cfg: 6.5,
      sampler_name: 'euler', scheduler: 'normal', denoise: 1,
      model: ['4', 0], positive: ['6', 0], negative: ['7', 0], latent_image: ['5', 0] } },
    '4': { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: 'model.safetensors' } },
    '5': { class_type: 'EmptyLatentImage', inputs: { width: 720, height: 1280, batch_size: 1 } },
    '6': { class_type: 'CLIPTextEncode', inputs: { text: prompt.slice(0, 800), clip: ['4', 1] } },
    '7': { class_type: 'CLIPTextEncode', inputs: {
      text: (negative || 'two heads, extra head, duplicate face, extra person, text, watermark').slice(0, 400),
      clip: ['4', 1] } },
    '8': { class_type: 'VAEDecode', inputs: { samples: ['3', 0], vae: ['4', 2] } },
    '9': { class_type: 'SaveImage', inputs: { filename_prefix: 'mugtee', images: ['8', 0] } },
  }
}

// MoviePy: scene join + caption + audio mix ka Python plan
export function moviepyEditScript(scenes: { file: string; caption?: string }[], voiceFile = 'voice.wav'): string {
  const list = scenes.slice(0, 30).map(s => `    "${esc(s.file)}",`).join('\n')
  return [
    'from moviepy import VideoFileClip, AudioFileClip, CompositeAudioClip, concatenate_videoclips',
    '',
    'files = [',
    list,
    ']',
    'clips = [VideoFileClip(f) for f in files]',
    'final = concatenate_videoclips(clips, method="compose")',
    `voice = AudioFileClip("${esc(voiceFile)}")`,
    'final = final.with_audio(CompositeAudioClip([voice]))',
    'final.write_videofile("mugtee-final.mp4", codec="libx264", audio_codec="aac", fps=30)',
  ].join('\n')
}

// LosslessCut wala kaam server par: bina re-encode trim (stream copy)
export function losslessTrimArgs(input: string, output: string, startSec: number, endSec: number): string[] {
  const s = Math.max(0, startSec), e = Math.max(s + 0.1, endSec)
  return ['ffmpeg', '-y', '-ss', s.toFixed(2), '-to', e.toFixed(2),
    '-i', input, '-c', 'copy', '-avoid_negative_ts', 'make_zero', output]
}

// Blender MCP / headless: 3D set ka scene plan + bpy script
export function blenderSceneScript(setName: string, props: string[]): string {
  const items = props.slice(0, 12).map((p, i) =>
    `add_prop("${esc(p)}", x=${(i % 4) * 2 - 3}, y=${Math.floor(i / 4) * 2})`).join('\n')
  return [
    'import bpy',
    'bpy.ops.wm.read_factory_settings(use_empty=True)',
    'def add_prop(name, x=0, y=0):',
    '    bpy.ops.mesh.primitive_cube_add(location=(x, y, 1))',
    '    bpy.context.object.name = name',
    `scene = bpy.context.scene; scene.name = "${esc(setName)}"`,
    items,
    'bpy.ops.object.camera_add(location=(0, -10, 4), rotation=(1.35, 0, 0))',
    'scene.camera = bpy.context.object',
    'scene.render.resolution_x, scene.render.resolution_y = 720, 1280',
    'scene.render.filepath = "mugtee-set.png"',
    'bpy.ops.render.render(write_still=True)',
  ].join('\n')
}

// Three.js: site par 3D preview ka scene config (browser render)
export function threeSceneConfig(theme: string) {
  return { theme: theme.slice(0, 60), background: '#0a0a0a',
    camera: { fov: 45, position: [0, 1.6, 6] },
    lights: [{ type: 'ambient', intensity: 0.6 },
      { type: 'directional', intensity: 1.4, color: '#d4af37', position: [3, 5, 4] }],
    ground: { color: '#141414' }, fog: { color: '#0a0a0a', near: 8, far: 22 } }
}

// WhisperX / Chatterbox worker request (asal kaam worker par)
export function whisperxRequest(audioUrl: string, language = 'hi') {
  return { endpoint: '/whisperx', body: { audio_url: audioUrl, language, word_timestamps: true, diarize: false } }
}
export function chatterboxRequest(text: string, language = 'hi') {
  return { endpoint: '/chatterbox', body: { text: text.replace(/[#*_`]/g, '').slice(0, 600), language } }
}

// Licence guard — ye do tool jaan-bujh kar band hain
export function fishSpeechGuard(plan: 'free' | 'paid' | 'hosted') {
  return { allowed: false, tool: 'fish-speech',
    wajah: 'Fish Audio licence: hosted TTS/voice-clone service bina written licence nahi; Mugtee user service mein nahi lagega. Free voice: VoiceStudio/Piper/Chatterbox.' }
}
export function audiocraftGuard(monetised: boolean) {
  return { allowed: !monetised, tool: 'audiocraft',
    wajah: monetised
      ? 'AudioCraft MusicGen weights CC-BY-NC (non-commercial) — paid/monetised video mein nahi. Music: Suno/procedural bed.'
      : 'Sirf mood reference, final monetised video mein nahi.' }
}
