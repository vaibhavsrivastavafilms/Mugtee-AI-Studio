// 6 tool hisaab test: node scripts/test-tools.mjs
import assert from 'node:assert'
import { toolStatus, toolsSummary } from '../lib/mugtee-studio/tools/registry.ts'
import { hyperframesHtml } from '../lib/mugtee-studio/tools/hyperframes.ts'
import { cuesFromWords, toSrt, parseWhisperWords } from '../lib/mugtee-studio/tools/captions.ts'
import { parseSilencedetect, keepRanges, ffmpegTrimFilter } from '../lib/mugtee-studio/tools/auto-editor.ts'
import { piperWorkerRequest } from '../lib/mugtee-studio/tools/piper.ts'
import { gsapScript, wordsFromText } from '../lib/mugtee-studio/tools/gsap-timeline.ts'

assert.equal(toolStatus({}).length, 18)
assert.match(toolsSummary({}), /^\d+\/18-chalu$/)
assert.equal(toolStatus({ PIPER_WORKER_URL: 'https://x' })
  .find(t => t.id === 'piper').sthiti, 'worker-juda')

const html = hyperframesHtml([
  { caption: 'Geeta ka gyaan', durationSec: 5 },
  { caption: 'Doosra scene yaha', durationSec: 5 }])
assert.match(html, /data-composition-id="mugtee-main"/)
assert.match(html, /data-duration="10"/)
assert.match(html, /data-start="5"/)
assert.match(html, /gsap\.timeline/)

const words = parseWhisperWords({ segments: [{ words: [
  { word: ' Geeta', start: 0, end: 0.4 }, { word: ' gyaan', start: 0.4, end: 0.9 }] }] })
assert.equal(words.length, 2)
assert.match(toSrt(cuesFromWords(words)), /00:00:00,000 --> 00:00:00,900/)

const sil = parseSilencedetect(
  'silence_start: 2.0\nsilence_end: 3.5 | silence_duration: 1.5', 10)
assert.deepEqual(sil, [{ start: 2, end: 3.5 }])
const keep = keepRanges(sil, 10)
assert.equal(keep.length, 2)
assert.match(ffmpegTrimFilter(keep), /aselect/)

assert.equal(piperWorkerRequest('Namaste #duniya').text, 'Namaste duniya')
const script = gsapScript(wordsFromText('ek do teen', 0, 3))
assert.match(script, /cap-w2/)
console.log('tools test PASS')

// horror-film 13 tool
import { manimChartScript, comfyuiWorkflow, moviepyEditScript, losslessTrimArgs,
  blenderSceneScript, threeSceneConfig, fishSpeechGuard, audiocraftGuard }
  from '../lib/mugtee-studio/tools/film13.ts'
const ids = toolStatus({}).map(t => t.id)
for (const id of ['wan','hyperframes','manim','blender-mcp','threejs','comfyui',
  'ffmpeg','moviepy','losslesscut','whisperx','fish-speech','chatterbox','audiocraft'])
  assert.ok(ids.includes(id), id)
assert.equal(toolStatus({}).find(t => t.id === 'fish-speech').sthiti, 'licence-band')
assert.equal(fishSpeechGuard('hosted').allowed, false)
assert.equal(audiocraftGuard(true).allowed, false)
assert.match(manimChartScript('Views', [{label:'A',value:10}]), /BarChart/)
assert.equal(comfyuiWorkflow('ek raja')['9'].class_type, 'SaveImage')
assert.match(moviepyEditScript([{file:'a.mp4'}]), /concatenate_videoclips/)
assert.ok(losslessTrimArgs('i.mp4','o.mp4',1,5).includes('copy'))
assert.match(blenderSceneScript('Set', ['ped']), /primitive_cube_add/)
assert.equal(threeSceneConfig('horror').camera.fov, 45)
console.log('film13 test PASS')
