// Gemini integration test — mock fetch, koi asal call/paisa nahi.
// Chalao: NODE_OPTIONS=--conditions=react-server npx tsx scripts/test-gemini.ts
process.env.GEMINI_API_KEY = 'test-key-not-real'

const calls: string[] = []
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47]),
  Buffer.alloc(6000, 7),
])
const pcm = Buffer.alloc(48000, 3)

;(globalThis as any).fetch = async (url: string, init: any) => {
  calls.push(String(url))
  if (init?.headers?.['x-goog-api-key'] !== 'test-key-not-real') {
    throw new Error('key header missing')
  }
  const body = JSON.parse(init.body)
  let parts: any[]
  if (String(url).includes('flash-image')) {
    if (body.generationConfig?.imageConfig?.aspectRatio !== '9:16') throw new Error('aspect galat')
    parts = [{ inlineData: { mimeType: 'image/png', data: png.toString('base64') } }]
  } else if (String(url).includes('tts')) {
    if (!body.generationConfig?.speechConfig?.voiceConfig?.prebuiltVoiceConfig?.voiceName) {
      throw new Error('voice config missing')
    }
    parts = [{ inlineData: { mimeType: 'audio/L16;codec=pcm;rate=24000', data: pcm.toString('base64') } }]
  } else {
    parts = [{
      text: JSON.stringify({
        hook: 'Ruko, ye baat sun kar tum hairaan ho jaoge.',
        lines: [
          'Ruko, ye baat sun kar tum hairaan ho jaoge.',
          'Beech mein asal seekh chhupi hai, dhyaan se suno.',
          'Aaj se shuru karo, kal khud ko shukriya bologe.',
        ],
        caption: 'Seedhi baat, kaam ki baat.',
      }),
    }]
  }
  return {
    ok: true,
    status: 200,
    json: async () => ({ candidates: [{ content: { parts } }] }),
  }
}

async function main() {
  const g = await import('../lib/mugtee-studio/gemini.server')
  const assert = (cond: unknown, msg: string) => {
    if (!cond) throw new Error('FAIL: ' + msg)
    console.log('ok -', msg)
  }

  assert(g.geminiStatus() === 'script+voice+image-fallback', 'status default: ' + g.geminiStatus())
  assert(g.geminiImageFirst() === false, 'image pehle nahi (paisa suraksha)')

  const script = await g.geminiScript({
    idea: 'Paise bachane ki galtiyan', mode: 'video', topic: 'paisa',
    character: { name: 'Ramesh Uncle', look: 'safed kurta', voice: 'buzurg awaaz' },
    baseLines: ['ek', 'do', 'teen'], totalSec: 32,
  })
  assert(script && script.lines.length === 3, 'script 3 lines Gemini se')

  const wav = await g.geminiTts('Namaste doston, aaj ki baat suno.', { name: 'Kamla Aunty' })
  assert(wav && wav.subarray(0, 4).toString() === 'RIFF' && wav.length === 44 + pcm.length,
    'TTS WAV header ke saath')

  const img = await g.geminiImage('3D Pixar still, robot', '9:16')
  assert(img && img[0] === 0x89, 'Nano Banana image bytes')

  process.env.GEMINI_IMAGE_ENABLED = '1'
  assert(g.geminiImageFirst() === true, 'flag par image pehle')
  process.env.GEMINI_API_ENABLED = '0'
  assert(g.geminiStatus() === 'band', 'master band')
  const off = await g.geminiTts('test')
  assert(off === null, 'band hone par call nahi')
  delete process.env.GEMINI_API_ENABLED
  delete process.env.GEMINI_API_KEY
  assert(g.geminiStatus() === 'key-nahi', 'key na ho to key-nahi')

  console.log(`\nSab pass. Mock calls: ${calls.length} (asal paisa zero)`)
}

main().catch((e) => { console.error(e); process.exit(1) })
